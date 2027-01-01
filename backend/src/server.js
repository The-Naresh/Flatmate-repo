require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { connectDB, getDbMode } = require('./config/db');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const flatmateRoutes = require('./routes/flatmates');
const roomRoutes = require('./routes/rooms');
const profileRoutes = require('./routes/profile');
const adminRoutes = require('./routes/admin');
const uploadRoutes = require('./routes/upload');

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);

function normalizeOrigin(origin) {
  return String(origin || '')
    .trim()
    .replace(/\/+$/, '');
}

const DEFAULT_CLIENT_URLS = [
  'http://localhost:3000',
  'https://flatmate-197.vercel.app',
  'https://flatmate-repo-hydrogen.vercel.app',
  'https://flatmate-*.vercel.app',
];

const configuredClientUrls = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map(normalizeOrigin).filter(Boolean)
  : [];

const rawClientUrls = Array.from(
  new Set([...configuredClientUrls, ...DEFAULT_CLIENT_URLS])
);

function isOriginAllowed(origin) {
  if (!origin) return true; // allow curl, Postman, server-to-server, and health checks
  const normalized = normalizeOrigin(origin);

  for (const allowed of rawClientUrls) {
    if (allowed === '*' || allowed === normalized) return true;

    // Support wildcard patterns like https://*.vercel.app or https://flatmate-*.vercel.app
    if (allowed.includes('*')) {
      const pattern = allowed
        .split('*')
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('[^./]*');
      if (new RegExp(`^${pattern}$`, 'i').test(normalized)) {
        return true;
      }
    }

    // Also allow Vercel preview deployments for a configured https://<project>.vercel.app URL
    const vercelMatch = allowed.match(/^https:\/\/([a-z0-9-]+)\.vercel\.app$/i);
    if (vercelMatch) {
      const projectPrefix = vercelMatch[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`^https://${projectPrefix}(-[a-z0-9-]+)?\\.vercel\\.app$`, 'i').test(normalized)) {
        return true;
      }
    }
  }

  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      console.warn(`CORS blocked origin: ${origin}. Allowed CLIENT_URL: ${rawClientUrls.join(', ')}`);
      const err = new Error(`CORS policy does not allow origin: ${origin}`);
      err.status = 403;
      return callback(err);
    },
    credentials: true,
    optionsSuccessStatus: 204,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'SpaceMate API',
    health: '/api/health',
    dbMode: getDbMode(),
  });
});

app.get('/api/health', (_req, res) => {
  const mode = getDbMode();
  const dbConnected = mode === 'mongoose' ? mongoose.connection.readyState === 1 : true;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    dbMode: mode,
    dbConnected,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/flatmates', flatmateRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Flatmate MVP API running on http://localhost:${PORT} (DB mode: ${getDbMode()})`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
