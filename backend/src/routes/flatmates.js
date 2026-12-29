const express = require('express');
const store = require('../config/store');
const { requireAuth } = require('../middleware/auth');
const { calculateCompatibility, sanitizeUser } = require('../utils/matching');

const router = express.Router();

function buildInterestMap(userMatches, currentUserId) {
  const map = new Map();
  for (const m of userMatches) {
    if (m.type !== 'flatmate') continue;
    const fromId = String(m.fromUser?._id || m.fromUser);
    const toId = String(m.toUser?._id || m.toUser);
    const otherId = fromId === String(currentUserId) ? toId : fromId;
    if (m.status === 'mutual') {
      map.set(otherId, 'mutual');
    } else if (fromId === String(currentUserId) && map.get(otherId) !== 'mutual') {
      map.set(otherId, 'sent');
    } else if (toId === String(currentUserId) && map.get(otherId) !== 'mutual') {
      map.set(otherId, 'received');
    }
  }
  return map;
}

router.get('/', requireAuth, async (req, res) => {
  try {
    const currentUser = req.user;
    const { location, minBudget, maxBudget, sleepSchedule, smoking, pets } = req.query;

    const [allUsers, userMatches] = await Promise.all([
      store.users.findAll(),
      store.matches.findForUser(currentUser._id),
    ]);

    const interestMap = buildInterestMap(userMatches, currentUser._id);
    const locQuery = (location || '').trim().toLowerCase();
    const minB = minBudget ? Number(minBudget) : null;
    const maxB = maxBudget ? Number(maxBudget) : null;

    const results = allUsers
      .filter((u) => String(u._id) !== String(currentUser._id) && u.role !== 'admin' && u.lookingForFlatmate !== false)
      .map((u) => {
        const candidate = sanitizeUser(u);
        const { score, matchedTraits } = calculateCompatibility(currentUser, candidate);
        return {
          ...candidate,
          compatibilityScore: score,
          matchedTraits,
          interestStatus: interestMap.get(String(candidate._id)) || 'none',
        };
      })
      .filter((c) => {
        if (locQuery) {
          const city = (c.location?.city || '').toLowerCase();
          const area = (c.location?.area || '').toLowerCase();
          if (!city.includes(locQuery) && !area.includes(locQuery)) return false;
        }
        if (minB !== null && Number(c.budget?.max ?? 0) < minB) return false;
        if (maxB !== null && Number(c.budget?.min ?? 0) > maxB) return false;
        if (sleepSchedule && c.lifestyle?.sleepSchedule !== sleepSchedule) return false;
        if (smoking && c.lifestyle?.smoking !== smoking) return false;
        if (pets && c.lifestyle?.pets !== pets) return false;
        return true;
      })
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    return res.json({ flatmates: results });
  } catch (err) {
    console.error('Find flatmates error:', err);
    return res.status(500).json({ message: 'Failed to load flatmates.' });
  }
});

router.get('/matches', requireAuth, async (req, res) => {
  try {
    const items = await store.matches.findForUser(req.user._id);
    const safe = items.map((m) => {
      const plain = typeof m.toObject === 'function' ? m.toObject() : { ...m };
      if (plain.status !== 'mutual') {
        if (plain.fromUser && typeof plain.fromUser === 'object') {
          delete plain.fromUser.email;
          delete plain.fromUser.phone;
        }
        if (plain.toUser && typeof plain.toUser === 'object') {
          delete plain.toUser.email;
          delete plain.toUser.phone;
        }
      }
      return plain;
    });
    return res.json({ matches: safe });
  } catch (err) {
    console.error('Matches error:', err);
    return res.status(500).json({ message: 'Failed to load matches.' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const target = await store.users.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'Flatmate profile not found.' });
    }
    const candidate = sanitizeUser(target);
    const { score, matchedTraits } = calculateCompatibility(req.user, candidate);
    const userMatches = await store.matches.findForUser(req.user._id);
    const interestMap = buildInterestMap(userMatches, req.user._id);

    return res.json({
      flatmate: {
        ...candidate,
        compatibilityScore: score,
        matchedTraits,
        interestStatus: interestMap.get(String(candidate._id)) || 'none',
      },
    });
  } catch (err) {
    console.error('Flatmate detail error:', err);
    return res.status(500).json({ message: 'Failed to fetch flatmate profile.' });
  }
});

router.post('/:id/interest', requireAuth, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (String(targetId) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot express interest in yourself.' });
    }

    const target = await store.users.findById(targetId);
    if (!target) {
      return res.status(404).json({ message: 'Flatmate not found.' });
    }

    const existingSent = await store.matches.findOne(req.user._id, targetId, 'flatmate');
    if (existingSent) {
      return res.json({
        message: 'Interest already expressed.',
        status: existingSent.status === 'mutual' ? 'mutual' : 'sent',
        match: existingSent,
      });
    }

    const { score } = calculateCompatibility(req.user, target);
    const reverse = await store.matches.findOne(targetId, req.user._id, 'flatmate');

    let status = 'interested';
    if (reverse) {
      status = 'mutual';
      await store.matches.updateStatus(reverse._id, 'mutual');
    }

    const created = await store.matches.create({
      fromUser: req.user._id,
      toUser: targetId,
      type: 'flatmate',
      status,
      compatibilityScore: score,
      message: req.body?.message || 'Interested in connecting as flatmates!',
    });

    return res.status(201).json({
      message: status === 'mutual' ? "It's a mutual match!" : 'Interest expressed successfully.',
      status: status === 'mutual' ? 'mutual' : 'sent',
      match: created,
    });
  } catch (err) {
    console.error('Express interest error:', err);
    return res.status(500).json({ message: 'Failed to express interest.' });
  }
});

module.exports = router;
