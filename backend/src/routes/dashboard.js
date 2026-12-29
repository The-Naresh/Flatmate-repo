const express = require('express');
const store = require('../config/store');
const { requireAuth } = require('../middleware/auth');
const {
  calculateProfileCompletion,
  calculateCompatibility,
  sanitizeUser,
} = require('../utils/matching');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const currentUser = req.user;
    const [allUsers, allRooms, userMatches] = await Promise.all([
      store.users.findAll(),
      store.rooms.findAll({ status: 'active' }),
      store.matches.findForUser(currentUser._id),
    ]);

    const sentSet = new Set();
    const receivedSet = new Set();
    const mutualSet = new Set();

    for (const m of userMatches) {
      if (m.type !== 'flatmate') continue;
      const fromId = String(m.fromUser?._id || m.fromUser);
      const toId = String(m.toUser?._id || m.toUser);
      if (m.status === 'mutual') {
        mutualSet.add(fromId === String(currentUser._id) ? toId : fromId);
      } else if (fromId === String(currentUser._id)) {
        sentSet.add(toId);
      } else if (toId === String(currentUser._id)) {
        receivedSet.add(fromId);
      }
    }

    const recommendedFlatmates = allUsers
      .filter((u) => String(u._id) !== String(currentUser._id) && u.role !== 'admin' && u.lookingForFlatmate !== false)
      .map((u) => {
        const candidate = sanitizeUser(u);
        const { score, matchedTraits } = calculateCompatibility(currentUser, candidate);
        const cid = String(candidate._id);
        let interestStatus = 'none';
        if (mutualSet.has(cid)) interestStatus = 'mutual';
        else if (sentSet.has(cid)) interestStatus = 'sent';
        else if (receivedSet.has(cid)) interestStatus = 'received';

        return {
          ...candidate,
          compatibilityScore: score,
          matchedTraits,
          interestStatus,
        };
      })
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore)
      .slice(0, 4);

    const approvedRoomIds = new Set(
      userMatches
        .filter((m) => m.type === 'room' && m.status === 'mutual' && m.targetRoom)
        .map((m) => String(m.targetRoom?._id || m.targetRoom))
    );

    const recentRooms = allRooms
      .filter((r) => r.isAvailable !== false)
      .slice(0, 4)
      .map((r) => {
        const plain = typeof r.toObject === 'function' ? r.toObject() : { ...r };
        const ownerObj = plain.owner && typeof plain.owner === 'object' ? { ...plain.owner } : plain.owner;
        const ownerId = String(ownerObj?._id || ownerObj || '');
        const isApproved =
          ownerId === String(currentUser._id) ||
          currentUser.role === 'admin' ||
          approvedRoomIds.has(String(plain._id));
        if (ownerObj && typeof ownerObj === 'object' && !isApproved) {
          delete ownerObj.email;
          delete ownerObj.phone;
        }
        return { ...plain, owner: ownerObj };
      });

    const profileCompletion = calculateProfileCompletion(currentUser);

    return res.json({
      user: currentUser,
      profileCompletion,
      recommendedFlatmates,
      recentRooms,
      stats: {
        totalMatches: mutualSet.size,
        sentInterests: sentSet.size,
        receivedInterests: receivedSet.size,
        activeListings: allRooms.filter((r) => r.isAvailable !== false).length,
      },
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ message: 'Failed to load dashboard data.' });
  }
});

module.exports = router;
