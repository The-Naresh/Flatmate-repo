const express = require('express');
const store = require('../config/store');
const { requireAuth } = require('../middleware/auth');
const { calculateProfileCompletion, sanitizeUser } = require('../utils/matching');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  return res.json({
    user: req.user,
    profileCompletion: calculateProfileCompletion(req.user),
  });
});

router.put('/', requireAuth, async (req, res) => {
  try {
    const allowed = ['name', 'avatar', 'phone', 'bio', 'lookingForFlatmate'];
    const updates = {};

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key];
      }
    }

    if (req.body.location) {
      updates.location = {
        city: String(req.body.location.city ?? req.user.location?.city ?? '').trim(),
        area: String(req.body.location.area ?? req.user.location?.area ?? '').trim(),
      };
    }

    if (req.body.budget) {
      const minVal = Math.max(0, Number(req.body.budget.min ?? req.user.budget?.min ?? 500));
      const maxVal = Math.max(minVal, Number(req.body.budget.max ?? req.user.budget?.max ?? 1500));
      updates.budget = {
        min: Number.isFinite(minVal) ? minVal : 500,
        max: Number.isFinite(maxVal) ? maxVal : 1500,
      };
    }

    if (req.body.lifestyle) {
      const lifestyleKeys = ['sleepSchedule', 'cleanliness', 'smoking', 'pets'];
      const nextLifestyle = { ...(req.user.lifestyle || {}) };
      for (const key of lifestyleKeys) {
        if (req.body.lifestyle[key] !== undefined) {
          nextLifestyle[key] = req.body.lifestyle[key];
        }
      }
      updates.lifestyle = nextLifestyle;
    }

    const updated = await store.users.updateById(req.user._id, updates);
    const sanitized = sanitizeUser(updated);

    return res.json({
      user: sanitized,
      profileCompletion: calculateProfileCompletion(sanitized),
      message: 'Profile updated successfully.',
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ message: 'Failed to update profile.' });
  }
});

router.post('/verify', requireAuth, async (req, res) => {
  try {
    const { documentType, documentUrl } = req.body;
    const resolvedDocUrl = documentUrl || req.user.verification?.documentUrl || '';
    if (!documentType || !resolvedDocUrl) {
      return res.status(400).json({ message: 'Document type and ID photo are required.' });
    }

    const updated = await store.users.updateById(req.user._id, {
      verification: {
        status: 'pending',
        documentType,
        documentUrl: resolvedDocUrl,
        submittedAt: new Date(),
        reviewNote: '',
      },
    });

    const sanitized = sanitizeUser(updated);
    return res.json({
      user: sanitized,
      profileCompletion: calculateProfileCompletion(sanitized),
      message: 'Identity verification submitted for review.',
    });
  } catch (err) {
    console.error('Submit verification error:', err);
    return res.status(500).json({ message: 'Failed to submit verification.' });
  }
});

module.exports = router;
