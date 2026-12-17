const express = require('express');
const store = require('../config/store');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const { location, minRent, maxRent, roomType, availableOnly } = req.query;
    const allRooms = await store.rooms.findAll({ status: 'active' });

    const locQuery = (location || '').trim().toLowerCase();
    const minR = minRent ? Number(minRent) : null;
    const maxR = maxRent ? Number(maxRent) : null;

    const filtered = allRooms.filter((r) => {
      if (availableOnly === 'true' && r.isAvailable === false) return false;
      if (locQuery) {
        const city = (r.location?.city || '').toLowerCase();
        const area = (r.location?.area || '').toLowerCase();
        const address = (r.location?.address || '').toLowerCase();
        if (!city.includes(locQuery) && !area.includes(locQuery) && !address.includes(locQuery)) return false;
      }
      if (minR !== null && Number(r.rent) < minR) return false;
      if (maxR !== null && Number(r.rent) > maxR) return false;
      if (roomType && r.roomType !== roomType) return false;
      return true;
    });

    return res.json({ rooms: filtered });
  } catch (err) {
    console.error('Get rooms error:', err);
    return res.status(500).json({ message: 'Failed to load rooms.' });
  }
});

router.get('/mine', requireAuth, async (req, res) => {
  try {
    const myRooms = await store.rooms.findAll({ owner: req.user._id });
    return res.json({ rooms: myRooms });
  } catch (err) {
    console.error('Get my rooms error:', err);
    return res.status(500).json({ message: 'Failed to load your listings.' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const room = await store.rooms.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ message: 'Room listing not found.' });
    }
    return res.json({ room });
  } catch (err) {
    console.error('Get room detail error:', err);
    return res.status(500).json({ message: 'Failed to load room details.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      title,
      description,
      location,
      rent,
      deposit,
      roomType,
      facilities,
      photos,
      availableFrom,
      isAvailable,
    } = req.body;

    if (!title || !description || !location?.city || !location?.area || rent === undefined || deposit === undefined || !roomType) {
      return res.status(400).json({
        message: 'Title, description, city, area, rent, deposit, and room type are required.',
      });
    }

    const created = await store.rooms.create({
      owner: req.user._id,
      title: String(title).trim(),
      description: String(description).trim(),
      location: {
        city: String(location.city).trim(),
        area: String(location.area).trim(),
        address: location.address ? String(location.address).trim() : '',
        lat: location.lat !== undefined && location.lat !== '' ? Number(location.lat) : undefined,
        lng: location.lng !== undefined && location.lng !== '' ? Number(location.lng) : undefined,
      },
      rent: Number(rent),
      deposit: Number(deposit),
      roomType,
      facilities: Array.isArray(facilities) ? facilities : [],
      photos: Array.isArray(photos) ? photos.slice(0, 1) : [],
      availableFrom: availableFrom || '',
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      status: 'active',
    });

    return res.status(201).json({ room: created, message: 'Room published successfully.' });
  } catch (err) {
    console.error('Create room error:', err);
    return res.status(500).json({ message: 'Failed to create room listing.' });
  }
});

router.put('/:id', requireAuth, async (req, res) => {
  try {
    const existing = await store.rooms.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Room listing not found.' });
    }

    const ownerId = String(existing.owner?._id || existing.owner);
    if (ownerId !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to edit this listing.' });
    }

    const updates = {};
    const fields = ['title', 'description', 'roomType', 'facilities', 'photos', 'availableFrom', 'isAvailable', 'status'];
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    if (Array.isArray(updates.photos)) updates.photos = updates.photos.slice(0, 1);
    if (req.body.rent !== undefined) updates.rent = Number(req.body.rent);
    if (req.body.deposit !== undefined) updates.deposit = Number(req.body.deposit);
    if (req.body.location) {
      updates.location = {
        city: req.body.location.city ?? existing.location?.city,
        area: req.body.location.area ?? existing.location?.area,
        address: req.body.location.address ?? existing.location?.address,
        lat: req.body.location.lat ?? existing.location?.lat,
        lng: req.body.location.lng ?? existing.location?.lng,
      };
    }

    const updated = await store.rooms.updateById(req.params.id, updates);
    return res.json({ room: updated, message: 'Room updated successfully.' });
  } catch (err) {
    console.error('Update room error:', err);
    return res.status(500).json({ message: 'Failed to update room listing.' });
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const existing = await store.rooms.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Room listing not found.' });
    }

    const ownerId = String(existing.owner?._id || existing.owner);
    if (ownerId !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this listing.' });
    }

    await store.rooms.deleteById(req.params.id);
    return res.json({ message: 'Room deleted successfully.' });
  } catch (err) {
    console.error('Delete room error:', err);
    return res.status(500).json({ message: 'Failed to delete room listing.' });
  }
});

router.post('/:id/interest', requireAuth, async (req, res) => {
  try {
    const room = await store.rooms.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ message: 'Room listing not found.' });
    }
    const ownerId = String(room.owner?._id || room.owner);
    if (ownerId === String(req.user._id)) {
      return res.status(400).json({ message: 'This is your own listing.' });
    }

    const existing = await store.matches.findOne(req.user._id, ownerId, 'room', room._id);
    if (existing) {
      return res.json({ message: 'Inquiry already sent to the owner.', match: existing });
    }

    const created = await store.matches.create({
      fromUser: req.user._id,
      toUser: ownerId,
      targetRoom: room._id,
      type: 'room',
      status: 'interested',
      message: req.body?.message || `Interested in "${room.title}"`,
    });

    return res.status(201).json({ message: 'Inquiry sent to room owner.', match: created });
  } catch (err) {
    console.error('Room interest error:', err);
    return res.status(500).json({ message: 'Failed to express interest in room.' });
  }
});

module.exports = router;
