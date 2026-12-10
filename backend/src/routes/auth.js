const express = require('express');
const jwt = require('jsonwebtoken');
const store = require('../config/store');
const { requireAuth } = require('../middleware/auth');
const { calculateProfileCompletion, sanitizeUser } = require('../utils/matching');

const router = express.Router();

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
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const parsedMin = minBudget !== undefined && minBudget !== '' ? Math.max(0, Number(minBudget)) : 500;
    const parsedMax = maxBudget !== undefined && maxBudget !== '' ? Math.max(parsedMin, Number(maxBudget)) : Math.max(1500, parsedMin);

    const created = await store.users.create({
      name: String(name).trim(),
      email,
      password,
      role: 'user',
      location: { city: city ? String(city).trim() : '', area: '' },
      budget: {
        min: Number.isFinite(parsedMin) ? parsedMin : 500,
        max: Number.isFinite(parsedMax) ? parsedMax : 1500,
      },
    });

    const user = sanitizeUser(created);
    const token = signToken(user);
    return res.status(201).json({
      token,
      user,
      profileCompletion: calculateProfileCompletion(user),
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Registration failed.' });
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
