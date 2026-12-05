const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Room = require('../models/Room');
const Match = require('../models/Match');
const Payment = require('../models/Payment');
const { getDbMode, loadLocalDb, saveLocalDb, createId } = require('./db');

const isMongo = () => getDbMode() === 'mongoose';

const users = {
  async findByEmail(email) {
    const normalized = String(email).toLowerCase().trim();
    if (isMongo()) return User.findOne({ email: normalized });
    const db = loadLocalDb();
    return db.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findById(id) {
    if (isMongo()) return User.findById(id);
    const db = loadLocalDb();
    return db.users.find((u) => String(u._id) === String(id)) || null;
  },

  async findAll() {
    if (isMongo()) return User.find().sort({ createdAt: -1 });
    const db = loadLocalDb();
    return [...db.users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async create(data) {
    if (isMongo()) {
      const user = new User(data);
      return user.save();
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const newUser = {
      _id: createId(),
      name: data.name,
      email: String(data.email).toLowerCase().trim(),
      password: hashedPassword,
      role: data.role || 'user',
      avatar: data.avatar || '',
      phone: data.phone || '',
      age: data.age || null,
      gender: data.gender || '',
      occupation: data.occupation || '',
      bio: data.bio || '',
      location: {
        city: data.location?.city || '',
        area: data.location?.area || '',
        address: data.location?.address || '',
        lat: data.location?.lat ?? null,
        lng: data.location?.lng ?? null,
      },
      budget: {
        min: Number(data.budget?.min ?? 500),
        max: Number(data.budget?.max ?? 1500),
      },
      lifestyle: {
        sleepSchedule: data.lifestyle?.sleepSchedule || 'Flexible',
        cleanliness: data.lifestyle?.cleanliness || 'Tidy',
        smoking: data.lifestyle?.smoking || 'Non-smoker',
        drinking: data.lifestyle?.drinking || 'Social',
        pets: data.lifestyle?.pets || 'Pet Friendly',
        foodPreference: data.lifestyle?.foodPreference || 'Flexible',
        workSchedule: data.lifestyle?.workSchedule || 'Hybrid',
        guests: data.lifestyle?.guests || 'Occasionally',
      },
      lookingForFlatmate: data.lookingForFlatmate ?? true,
      verification: {
        status: 'unverified',
        documentType: '',
        documentNumber: '',
        documentUrl: '',
        reviewNote: '',
      },
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(newUser);
    saveLocalDb(db);
    return newUser;
  },

  async updateById(id, updates) {
    if (isMongo()) {
      return User.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });
    }
    const db = loadLocalDb();
    const idx = db.users.findIndex((u) => String(u._id) === String(id));
    if (idx === -1) return null;
    const current = db.users[idx];
    const merged = {
      ...current,
      ...updates,
      location: updates.location ? { ...current.location, ...updates.location } : current.location,
      budget: updates.budget ? { ...current.budget, ...updates.budget } : current.budget,
      lifestyle: updates.lifestyle ? { ...current.lifestyle, ...updates.lifestyle } : current.lifestyle,
      verification: updates.verification
        ? { ...current.verification, ...updates.verification }
        : current.verification,
      updatedAt: new Date().toISOString(),
    };
    db.users[idx] = merged;
    saveLocalDb(db);
    return merged;
  },

  async comparePassword(user, candidate) {
    if (isMongo() && typeof user.comparePassword === 'function') {
      return user.comparePassword(candidate);
    }
    return bcrypt.compare(candidate, user.password);
  },
};

const rooms = {
  async findAll(filter = {}) {
    if (isMongo()) {
      const query = {};
      if (filter.status) query.status = filter.status;
      if (filter.owner) query.owner = filter.owner;
      return Room.find(query)
        .populate('owner', 'name email avatar occupation verification location phone')
        .sort({ createdAt: -1 });
    }
    const db = loadLocalDb();
    const userMap = new Map(db.users.map((u) => [String(u._id), u]));
    return db.rooms
      .filter((r) => {
        if (filter.status && r.status !== filter.status) return false;
        if (filter.owner && String(r.owner) !== String(filter.owner)) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => {
        const owner = userMap.get(String(r.owner));
        return {
          ...r,
          owner: owner
            ? {
                _id: owner._id,
                name: owner.name,
                email: owner.email,
                avatar: owner.avatar,
                occupation: owner.occupation,
                verification: owner.verification,
                location: owner.location,
                phone: owner.phone,
              }
            : null,
        };
      });
  },

  async findById(id) {
    if (isMongo()) {
      return Room.findById(id).populate('owner', 'name email avatar occupation verification location phone');
    }
    const db = loadLocalDb();
    const room = db.rooms.find((r) => String(r._id) === String(id));
    if (!room) return null;
    const owner = db.users.find((u) => String(u._id) === String(room.owner));
    return {
      ...room,
      owner: owner
        ? {
            _id: owner._id,
            name: owner.name,
            email: owner.email,
            avatar: owner.avatar,
            occupation: owner.occupation,
            verification: owner.verification,
            location: owner.location,
            phone: owner.phone,
          }
        : null,
    };
  },

  async create(data) {
    if (isMongo()) {
      const room = await Room.create(data);
      return Room.findById(room._id).populate('owner', 'name email avatar occupation verification location phone');
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const newRoom = {
      _id: createId(),
      owner: data.owner,
      title: data.title,
      description: data.description,
      location: {
        city: data.location?.city || '',
        area: data.location?.area || '',
        address: data.location?.address || '',
        lat: data.location?.lat ?? null,
        lng: data.location?.lng ?? null,
      },
      rent: Number(data.rent),
      deposit: Number(data.deposit),
      roomType: data.roomType,
      facilities: Array.isArray(data.facilities) ? data.facilities : [],
      photos: Array.isArray(data.photos) ? data.photos : [],
      availableFrom: data.availableFrom || '',
      isAvailable: data.isAvailable ?? true,
      status: data.status || 'active',
      createdAt: now,
      updatedAt: now,
    };
    db.rooms.push(newRoom);
    saveLocalDb(db);
    return rooms.findById(newRoom._id);
  },

  async updateById(id, updates) {
    if (isMongo()) {
      return Room.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true }).populate(
        'owner',
        'name email avatar occupation verification location phone'
      );
    }
    const db = loadLocalDb();
    const idx = db.rooms.findIndex((r) => String(r._id) === String(id));
    if (idx === -1) return null;
    const current = db.rooms[idx];
    db.rooms[idx] = {
      ...current,
      ...updates,
      location: updates.location ? { ...current.location, ...updates.location } : current.location,
      updatedAt: new Date().toISOString(),
    };
    saveLocalDb(db);
    return rooms.findById(id);
  },

  async deleteById(id) {
    if (isMongo()) {
      return Room.findByIdAndDelete(id);
    }
    const db = loadLocalDb();
    const idx = db.rooms.findIndex((r) => String(r._id) === String(id));
    if (idx === -1) return null;
    const [removed] = db.rooms.splice(idx, 1);
    saveLocalDb(db);
    return removed;
  },
};

const matches = {
  async findForUser(userId) {
    if (isMongo()) {
      return Match.find({ $or: [{ fromUser: userId }, { toUser: userId }] })
        .populate('fromUser', 'name avatar occupation location verification')
        .populate('toUser', 'name avatar occupation location verification')
        .populate('targetRoom', 'title rent location photos')
        .sort({ createdAt: -1 });
    }
    const db = loadLocalDb();
    const userMap = new Map(db.users.map((u) => [String(u._id), u]));
    const roomMap = new Map(db.rooms.map((r) => [String(r._id), r]));
    return db.matches
      .filter((m) => String(m.fromUser) === String(userId) || String(m.toUser) === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((m) => {
        const from = userMap.get(String(m.fromUser));
        const to = userMap.get(String(m.toUser));
        const room = m.targetRoom ? roomMap.get(String(m.targetRoom)) : null;
        return {
          ...m,
          fromUser: from
            ? { _id: from._id, name: from.name, avatar: from.avatar, occupation: from.occupation, location: from.location, verification: from.verification }
            : m.fromUser,
          toUser: to
            ? { _id: to._id, name: to.name, avatar: to.avatar, occupation: to.occupation, location: to.location, verification: to.verification }
            : m.toUser,
          targetRoom: room
            ? { _id: room._id, title: room.title, rent: room.rent, location: room.location, photos: room.photos }
            : null,
        };
      });
  },

  async findOne(fromUser, toUser, type = 'flatmate', targetRoom = null) {
    if (isMongo()) {
      const query = { fromUser, toUser, type };
      if (targetRoom) query.targetRoom = targetRoom;
      return Match.findOne(query);
    }
    const db = loadLocalDb();
    return (
      db.matches.find(
        (m) =>
          String(m.fromUser) === String(fromUser) &&
          String(m.toUser) === String(toUser) &&
          m.type === type &&
          (!targetRoom || String(m.targetRoom) === String(targetRoom))
      ) || null
    );
  },

  async create(data) {
    if (isMongo()) {
      return Match.create(data);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const doc = {
      _id: createId(),
      fromUser: data.fromUser,
      toUser: data.toUser,
      targetRoom: data.targetRoom || null,
      type: data.type || 'flatmate',
      status: data.status || 'interested',
      compatibilityScore: data.compatibilityScore || 0,
      message: data.message || '',
      createdAt: now,
      updatedAt: now,
    };
    db.matches.push(doc);
    saveLocalDb(db);
    return doc;
  },

  async updateStatus(id, status) {
    if (isMongo()) {
      return Match.findByIdAndUpdate(id, { $set: { status } }, { new: true });
    }
    const db = loadLocalDb();
    const idx = db.matches.findIndex((m) => String(m._id) === String(id));
    if (idx === -1) return null;
    db.matches[idx] = { ...db.matches[idx], status, updatedAt: new Date().toISOString() };
    saveLocalDb(db);
    return db.matches[idx];
  },
};

const payments = {
  async create(data) {
    if (isMongo()) return Payment.create(data);
    const db = loadLocalDb();
    const doc = { _id: createId(), ...data, createdAt: new Date().toISOString() };
    db.payments = db.payments || [];
    db.payments.push(doc);
    saveLocalDb(db);
    return doc;
  },
};

module.exports = { users, rooms, matches, payments };
