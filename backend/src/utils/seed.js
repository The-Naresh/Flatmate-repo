require('dotenv').config();
process.env.SEED_DEMO_DATA = 'true';
const { connectDB } = require('../config/db');

(async () => {
  try {
    await connectDB();
    console.log('Database check & seed complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
})();
