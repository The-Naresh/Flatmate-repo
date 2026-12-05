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
    const allowed = ['name', 'avatar', 'phone', 'age', 'gender', 'occupation', 'bio', 'lookingForFlatmate'];
    const updates = {};

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (req.body.age !== undefined) {
      updates.age = req.body.age ? Number(req.body.age) : undefined;
    }

    if (req.body.location) {
      updates.location = {
        city: req.body.location.city ?? req.user.location?.city ?? '',
        area: req.body.location.area ?? req.user.location?.area ?? '',
        address: req.body.location.address ?? req.user.location?.address ?? '',
        lat: req.body.location.lat ?? req.user.location?.lat,
        lng: req.body.location.lng ?? req.user.location?.lng,
      };
    }

    if (req.body.budget) {
      updates.budget = {
        min: Number(req.body.budget.min ?? req.user.budget?.min ?? 500),
        max: Number(req.body.budget.max ?? req.user.budget?.max ?? 1500),
      };
    }

    if (req.body.lifestyle) {
      updates.lifestyle = {
        ...(req.user.lifestyle || {}),
        ...req.body.lifestyle,
      };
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
    const { documentType, documentNumber, documentUrl } = req.body;
    if (!documentType || !documentNumber) {
      return res.status(400).json({ message: 'Document type and document number are required.' });
    }

    const updated = await store.users.updateById(req.user._id, {
      verification: {
        status: 'pending',
        documentType,
        documentNumber,
        documentUrl: documentUrl || req.user.verification?.documentUrl || '',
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
