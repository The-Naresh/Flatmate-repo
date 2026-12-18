const express = require('express');
const jwt = require('jsonwebtoken');
const store = require('../config/store');
const { requireAuth } = require('../middleware/auth');
const { calculateProfileCompletion, sanitizeUser } = require('../utils/matching');
const { generateOtp, hashOtp, sendOtpEmail } = require('../utils/mailer');

const router = express.Router();
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function signToken(user) {
  return jwt.sign(
    { id: String(user._id), role: user.role },
    process.env.JWT_SECRET || 'dev_flatmate_mvp_secret_key_2026',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, city, minBudget, maxBudget } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await store.users.findByEmail(email);
    if (existing && existing.emailVerified !== false) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const parsedMin = minBudget !== undefined && minBudget !== '' ? Math.max(0, Number(minBudget)) : 500;
    const parsedMax = maxBudget !== undefined && maxBudget !== '' ? Math.max(parsedMin, Number(maxBudget)) : Math.max(1500, parsedMin);

    const otp = generateOtp();
    const emailOtp = {
      codeHash: hashOtp(otp),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attempts: 0,
    };

    const userPayload = {
      name: String(name).trim(),
      password,
      emailVerified: false,
      emailOtp,
      location: { city: city ? String(city).trim() : '', area: '' },
      budget: {
        min: Number.isFinite(parsedMin) ? parsedMin : 500,
        max: Number.isFinite(parsedMax) ? parsedMax : 1500,
      },
    };

    const userRecord = existing
      ? await store.users.updateById(existing._id, userPayload)
      : await store.users.create({
          ...userPayload,
          email,
          role: 'user',
        });

    try {
      await sendOtpEmail({ to: userRecord.email, name: userRecord.name, otp });
    } catch (mailErr) {
      if (!existing && userRecord?._id) {
        await store.users.deleteById(userRecord._id).catch(() => {});
      }
      console.error('Register OTP email error:', mailErr);
      return res.status(502).json({
        message: 'Could not send verification email. Please check email settings or try again.',
      });
    }

    return res.status(existing ? 200 : 201).json({
      requiresVerification: true,
      email: userRecord.email,
      message: 'Verification code sent to your email.',
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Registration failed.' });
  }
});

router.post('/verify-email', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and 6-digit verification code are required.' });
    }

    const found = await store.users.findByEmail(email);
    if (!found) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    if (found.emailVerified !== false) {
      const user = sanitizeUser(found);
      return res.json({
        token: signToken(user),
        user,
        profileCompletion: calculateProfileCompletion(user),
      });
    }

    const otpState = found.emailOtp || {};
    if (!otpState.codeHash || !otpState.expiresAt) {
      return res.status(400).json({ message: 'No active verification code. Please request a new one.' });
    }

    if ((otpState.attempts || 0) >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ message: 'Too many invalid attempts. Please request a new code.' });
    }

    if (new Date(otpState.expiresAt).getTime() < Date.now()) {
      return res.status(400).json({ message: 'Verification code has expired. Please request a new one.' });
    }

    if (hashOtp(otp) !== otpState.codeHash) {
      await store.users.updateById(found._id, {
        emailOtp: { ...otpState, attempts: (otpState.attempts || 0) + 1 },
      });
      return res.status(400).json({ message: 'Invalid verification code.' });
    }

    const updated = await store.users.updateById(found._id, {
      emailVerified: true,
      emailOtp: { codeHash: '', expiresAt: null, attempts: 0 },
    });

    const user = sanitizeUser(updated);
    const token = signToken(user);
    return res.json({
      token,
      user,
      profileCompletion: calculateProfileCompletion(user),
    });
  } catch (err) {
    console.error('Verify email error:', err);
    return res.status(500).json({ message: 'Email verification failed.' });
  }
});

router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const found = await store.users.findByEmail(email);
    if (!found) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    if (found.emailVerified !== false) {
      return res.status(400).json({ message: 'Email is already verified. Please sign in.' });
    }

    const otp = generateOtp();
    await store.users.updateById(found._id, {
      emailOtp: {
        codeHash: hashOtp(otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
        attempts: 0,
      },
    });

    await sendOtpEmail({ to: found.email, name: found.name, otp });
    return res.json({
      message: 'A new verification code has been sent to your email.',
    });
  } catch (err) {
    console.error('Resend OTP error:', err);
    return res.status(500).json({ message: 'Failed to resend verification code.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const found = await store.users.findByEmail(email);
    if (!found) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await store.users.comparePassword(found, password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (found.emailVerified === false) {
      return res.status(403).json({
        requiresVerification: true,
        email: found.email,
        message: 'Please verify your email address before signing in.',
      });
    }

    const user = sanitizeUser(found);
    const token = signToken(user);
    return res.json({
      token,
      user,
      profileCompletion: calculateProfileCompletion(user),
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Login failed.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({
    user: req.user,
    profileCompletion: calculateProfileCompletion(req.user),
  });
});

module.exports = router;
