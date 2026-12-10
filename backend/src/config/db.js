const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const Room = require('../models/Room');
const Match = require('../models/Match');
const { getSeedPayload } = require('../utils/seedData');

const LOCAL_DB_PATH = path.join(__dirname, '../../data/local-db.json');

let mode = 'mongoose'; // 'mongoose' | 'local'
let localCache = null;

function createId() {
  return new mongoose.Types.ObjectId().toString();
}

function ensureLocalFile() {
  const dir = path.dirname(LOCAL_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadLocalDb() {
  if (localCache) return localCache;
  ensureLocalFile();
  if (fs.existsSync(LOCAL_DB_PATH)) {
    try {
      localCache = JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf8'));
      return localCache;
    } catch {
      localCache = { users: [], rooms: [], matches: [], payments: [] };
      return localCache;
    }
  }
  localCache = { users: [], rooms: [], matches: [], payments: [] };
  return localCache;
}

function saveLocalDb(data) {
  ensureLocalFile();
  localCache = data;
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

async function seedIfEmpty() {
  if (process.env.SEED_DEMO_DATA !== 'true') return;

  if (mode === 'mongoose') {
    const count = await User.countDocuments();
    if (count > 0) return;
    const payload = await getSeedPayload(createId);
    // Insert directly to avoid double-hashing already hashed passwords
    await User.collection.insertMany(
      payload.users.map((u) => ({
        ...u,
        _id: new mongoose.Types.ObjectId(u._id),
        createdAt: new Date(u.createdAt),
        updatedAt: new Date(u.updatedAt),
      }))
    );
    await Room.collection.insertMany(
      payload.rooms.map((r) => ({
        ...r,
        _id: new mongoose.Types.ObjectId(r._id),
        owner: new mongoose.Types.ObjectId(r.owner),
        createdAt: new Date(r.createdAt),
        updatedAt: new Date(r.updatedAt),
      }))
    );
    await Match.collection.insertMany(
      payload.matches.map((m) => ({
        ...m,
        _id: new mongoose.Types.ObjectId(m._id),
        fromUser: new mongoose.Types.ObjectId(m.fromUser),
        toUser: new mongoose.Types.ObjectId(m.toUser),
        targetRoom: m.targetRoom ? new mongoose.Types.ObjectId(m.targetRoom) : null,
        createdAt: new Date(m.createdAt),
        updatedAt: new Date(m.updatedAt),
      }))
    );
    console.log('Seeded MongoDB with demo users, rooms, and matches.');
  } else {
    const db = loadLocalDb();
    if (db.users && db.users.length > 0) return;
    const payload = await getSeedPayload(createId);
    saveLocalDb(payload);
    console.log('Seeded local JSON fallback database with demo users, rooms, and matches.');
  }
}

async function connectDB() {
  const isProd = process.env.NODE_ENV === 'production';
  const uri = (process.env.MONGODB_URI || '').trim();
  const allowFallback = !isProd && process.env.ALLOW_LOCAL_DB_FALLBACK === 'true';

  if (!uri) {
    if (!allowFallback) {
      throw new Error(
        'MONGODB_URI is not set. Configure your MongoDB Atlas connection string in backend/.env (or environment variables).'
      );
    }
    mode = 'local';
    console.warn('MONGODB_URI not set. Using local JSON store fallback at data/local-db.json (development only).');
    await seedIfEmpty();
    return;
  }

  if (isProd && /^mongodb:\/\/(localhost|127\.0\.0\.1)/i.test(uri)) {
    throw new Error('MONGODB_URI points to localhost in production. Set a MongoDB Atlas URI.');
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    });
    mode = 'mongoose';
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB runtime error:', err.message);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected.');
    });
    console.log(`Connected to MongoDB (${mongoose.connection.name})`);
    await seedIfEmpty();
  } catch (err) {
    if (!allowFallback) {
      console.error('MongoDB connection failed:', err.message);
      throw err;
    }
    mode = 'local';
    console.warn(`MongoDB unavailable (${err.message}). Using local JSON store fallback at data/local-db.json.`);
    await seedIfEmpty();
  }
}

function getDbMode() {
  return mode;
}

module.exports = {
  connectDB,
  getDbMode,
  loadLocalDb,
  saveLocalDb,
  createId,
};
