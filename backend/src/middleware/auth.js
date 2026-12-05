const jwt = require('jsonwebtoken');
const store = require('../config/store');
const { sanitizeUser } = require('../utils/matching');

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication token required.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_flatmate_mvp_secret_key_2026');
    const user = await store.users.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User account not found.' });
    }

    req.user = sanitizeUser(user);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin privileges required.' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
