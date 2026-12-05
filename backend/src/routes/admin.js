const express = require('express');
const store = require('../config/store');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { sanitizeUser } = require('../utils/matching');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/overview', async (_req, res) => {
  try {
    const [allUsers, allRooms] = await Promise.all([store.users.findAll(), store.rooms.findAll()]);
    return res.json({
      stats: {
        totalUsers: allUsers.length,
        verifiedUsers: allUsers.filter((u) => u.verification?.status === 'verified').length,
        pendingVerifications: allUsers.filter((u) => u.verification?.status === 'pending').length,
        totalRooms: allRooms.length,
        activeRooms: allRooms.filter((r) => r.status === 'active').length,
      },
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ message: 'Failed to load admin overview.' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const { search, verificationStatus } = req.query;
    const allUsers = await store.users.findAll();
    const q = (search || '').trim().toLowerCase();

    const filtered = allUsers
      .map(sanitizeUser)
      .filter((u) => {
        if (verificationStatus && u.verification?.status !== verificationStatus) return false;
        if (q) {
          const matchName = (u.name || '').toLowerCase().includes(q);
          const matchEmail = (u.email || '').toLowerCase().includes(q);
          const matchCity = (u.location?.city || '').toLowerCase().includes(q);
          if (!matchName && !matchEmail && !matchCity) return false;
        }
        return true;
      });

    return res.json({ users: filtered });
  } catch (err) {
    console.error('Admin users error:', err);
    return res.status(500).json({ message: 'Failed to load users.' });
  }
});

router.get('/verifications', async (req, res) => {
  try {
    const { status } = req.query;
    const allUsers = await store.users.findAll();

    const requests = allUsers
      .map(sanitizeUser)
      .filter((u) => {
        const s = u.verification?.status || 'unverified';
        if (status && status !== 'all') return s === status;
        return s !== 'unverified';
      });

    return res.json({ requests });
  } catch (err) {
    console.error('Admin verifications error:', err);
    return res.status(500).json({ message: 'Failed to load verification requests.' });
  }
});

router.patch('/verifications/:userId', async (req, res) => {
  try {
    const { action, reviewNote } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: "Action must be 'approve' or 'reject'." });
    }

    const target = await store.users.findById(req.params.userId);
    if (!target) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const nextStatus = action === 'approve' ? 'verified' : 'rejected';
    const updated = await store.users.updateById(req.params.userId, {
      verification: {
        ...(target.verification || {}),
        status: nextStatus,
        reviewedAt: new Date(),
        reviewNote:
          reviewNote ||
          (action === 'approve' ? 'Identity document verified by admin.' : 'Document unclear or invalid.'),
      },
    });

    return res.json({
      user: sanitizeUser(updated),
      message: `Verification ${nextStatus}.`,
    });
  } catch (err) {
    console.error('Admin verification review error:', err);
    return res.status(500).json({ message: 'Failed to update verification status.' });
  }
});

router.get('/rooms', async (_req, res) => {
  try {
    const allRooms = await store.rooms.findAll();
    return res.json({ rooms: allRooms });
  } catch (err) {
    console.error('Admin rooms error:', err);
    return res.status(500).json({ message: 'Failed to load room listings.' });
  }
});

router.patch('/rooms/:roomId', async (req, res) => {
  try {
    const existing = await store.rooms.findById(req.params.roomId);
    if (!existing) {
      return res.status(404).json({ message: 'Room listing not found.' });
    }

    const updates = {};
    if (req.body.status && ['active', 'inactive'].includes(req.body.status)) {
      updates.status = req.body.status;
    }
    if (req.body.isAvailable !== undefined) {
      updates.isAvailable = Boolean(req.body.isAvailable);
    }

    const updated = await store.rooms.updateById(req.params.roomId, updates);
    return res.json({ room: updated, message: 'Room listing updated.' });
  } catch (err) {
    console.error('Admin room update error:', err);
    return res.status(500).json({ message: 'Failed to update room listing.' });
  }
});

router.delete('/rooms/:roomId', async (req, res) => {
  try {
    const existing = await store.rooms.findById(req.params.roomId);
    if (!existing) {
      return res.status(404).json({ message: 'Room listing not found.' });
    }
    await store.rooms.deleteById(req.params.roomId);
    return res.json({ message: 'Room listing deleted.' });
  } catch (err) {
    console.error('Admin room delete error:', err);
    return res.status(500).json({ message: 'Failed to delete room listing.' });
  }
});

module.exports = router;
