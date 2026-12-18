const express = require('express');
const jwt = require('jsonwebtoken');
const store = require('../config/store');
const { requireAuth } = require('../middleware/auth');
const { calculateProfileCompletion, sanitizeUser } = require('../utils/matching');
const { generateOtp, hashOtp, sendOtpEmail } = require('../utils/mailer');

const router = express.Router();
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

// Hold unverified registrations in memory so nothing is persisted to the DB until OTP verification succeeds.
const pendingRegistrations = new Map();

function normalizeEmail(email) {
  return String(email || '').toLowerCase().trim();
}

function purgeExpiredPending() {
  const now = Date.now();
  for (const [key, entry] of pendingRegistrations.entries()) {
    if (!entry || entry.expiresAt <= now) {
      pendingRegistrations.delete(key);
    }
  }
}

function formatMailErrorMessage(err) {
  const code = String(err?.code || '').toUpperCase();
  const msg = String(err?.message || '');
  if (code === 'EAUTH' || err?.responseCode === 535) {
    return 'Could not send verification email: SMTP authentication failed. Check email credentials.';
  }
  if (['ETIMEDOUT', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'ESOCKET'].includes(code) || /timeout/i.test(msg)) {
    return 'Could not send verification email: SMTP connection blocked or timed out. Use BREVO_API_KEY, RESEND_API_KEY, or SMTP port 2525.';
  }
  if (msg.includes('No email provider configured')) {
    return 'Could not send verification email: No email provider is configured on the server.';
  }
  return 'Could not send verification email. Please check email settings or try again.';
}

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
    const normalizedEmail = normalizeEmail(email);
    const trimmedName = String(name || '').trim();

    if (!trimmedName || !normalizedEmail || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    purgeExpiredPending();

    const existing = await store.users.findByEmail(normalizedEmail);
    if (existing && existing.emailVerified !== false) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    if (existing && existing.emailVerified === false) {
      await store.users.deleteById(existing._id).catch(() => {});
    }

    const parsedMin = minBudget !== undefined && minBudget !== '' ? Math.max(0, Number(minBudget)) : 500;
    const parsedMax = maxBudget !== undefined && maxBudget !== '' ? Math.max(parsedMin, Number(maxBudget)) : Math.max(1500, parsedMin);

    const otp = generateOtp();
    const pendingEntry = {
      userData: {
        name: trimmedName,
        email: normalizedEmail,
        password: String(password),
        role: 'user',
        location: { city: city ? String(city).trim() : '', area: '' },
        budget: {
          min: Number.isFinite(parsedMin) ? parsedMin : 500,
          max: Number.isFinite(parsedMax) ? parsedMax : 1500,
        },
      },
      codeHash: hashOtp(otp),
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
    };

    try {
      await sendOtpEmail({ to: normalizedEmail, name: trimmedName, otp });
    } catch (mailErr) {
      console.error('Register OTP email error:', mailErr);
      return res.status(502).json({
        message: formatMailErrorMessage(mailErr),
      });
    }

    pendingRegistrations.set(normalizedEmail, pendingEntry);

    return res.status(200).json({
      requiresVerification: true,
      email: normalizedEmail,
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
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !otp) {
      return res.status(400).json({ message: 'Email and 6-digit verification code are required.' });
    }

    purgeExpiredPending();
    const pending = pendingRegistrations.get(normalizedEmail);

    if (pending) {
      if ((pending.attempts || 0) >= MAX_OTP_ATTEMPTS) {
        return res.status(429).json({ message: 'Too many invalid attempts. Please request a new code.' });
      }
      if (pending.expiresAt < Date.now()) {
        pendingRegistrations.delete(normalizedEmail);
        return res.status(400).json({ message: 'Verification code has expired. Please register again.' });
      }
      if (hashOtp(otp) !== pending.codeHash) {
        pending.attempts = (pending.attempts || 0) + 1;
        return res.status(400).json({ message: 'Invalid verification code.' });
      }

      const existing = await store.users.findByEmail(normalizedEmail);
      if (existing && existing.emailVerified !== false) {
        pendingRegistrations.delete(normalizedEmail);
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }
      if (existing && existing.emailVerified === false) {
        await store.users.deleteById(existing._id).catch(() => {});
      }

      const created = await store.users.create({
        ...pending.userData,
        emailVerified: true,
        emailOtp: { codeHash: '', expiresAt: null, attempts: 0 },
      });
      pendingRegistrations.delete(normalizedEmail);

      const user = sanitizeUser(created);
      const token = signToken(user);
      return res.status(201).json({
        token,
        user,
        profileCompletion: calculateProfileCompletion(user),
      });
    }

    const found = await store.users.findByEmail(normalizedEmail);
    if (!found) {
      return res.status(404).json({ message: 'No pending registration found. Please register again.' });
    }

    if (found.emailVerified !== false) {
      return res.status(400).json({ message: 'Email is already verified. Please sign in.' });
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
    const normalizedEmail = normalizeEmail(req.body?.email);
    if (!normalizedEmail) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    purgeExpiredPending();
    const pending = pendingRegistrations.get(normalizedEmail);

    if (pending) {
      const otp = generateOtp();
      try {
        await sendOtpEmail({ to: normalizedEmail, name: pending.userData.name, otp });
      } catch (mailErr) {
        console.error('Resend OTP email error:', mailErr);
        return res.status(502).json({ message: formatMailErrorMessage(mailErr) });
      }

      pending.codeHash = hashOtp(otp);
      pending.expiresAt = Date.now() + OTP_TTL_MS;
      pending.attempts = 0;

      return res.json({
        message: 'A new verification code has been sent to your email.',
      });
    }

    const found = await store.users.findByEmail(normalizedEmail);
    if (!found) {
      return res.status(404).json({ message: 'No pending registration found. Please register again.' });
    }

    if (found.emailVerified !== false) {
      return res.status(400).json({ message: 'Email is already verified. Please sign in.' });
    }

    const otp = generateOtp();
    try {
      await sendOtpEmail({ to: found.email, name: found.name, otp });
    } catch (mailErr) {
      console.error('Resend OTP email error:', mailErr);
      return res.status(502).json({ message: formatMailErrorMessage(mailErr) });
    }

    await store.users.updateById(found._id, {
      emailOtp: {
        codeHash: hashOtp(otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
        attempts: 0,
      },
    });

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
