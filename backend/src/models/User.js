const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const lifestyleSchema = new mongoose.Schema(
  {
    sleepSchedule: {
      type: String,
      enum: ['Early Bird', 'Night Owl', 'Flexible'],
      default: 'Flexible',
    },
    cleanliness: {
      type: String,
      enum: ['Neat Freak', 'Tidy', 'Relaxed'],
      default: 'Tidy',
    },
    smoking: {
      type: String,
      enum: ['Non-smoker', 'Occasional', 'Smoker'],
      default: 'Non-smoker',
    },
    pets: {
      type: String,
      enum: ['No Pets', 'Pet Friendly', 'Has Pets'],
      default: 'Pet Friendly',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    avatar: { type: String, default: '' },
    phone: { type: String, default: '', trim: true },
    bio: { type: String, default: '', maxlength: 600, trim: true },
    location: {
      city: { type: String, default: '', trim: true },
      area: { type: String, default: '', trim: true },
    },
    budget: {
      min: { type: Number, default: 500, min: 0 },
      max: { type: Number, default: 1500, min: 0 },
    },
    lifestyle: { type: lifestyleSchema, default: () => ({}) },
    lookingForFlatmate: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: true },
    emailOtp: {
      codeHash: { type: String, default: '' },
      expiresAt: { type: Date },
      attempts: { type: Number, default: 0 },
    },
    verification: {
      status: {
        type: String,
        enum: ['unverified', 'pending', 'verified', 'rejected'],
        default: 'unverified',
      },
      documentType: { type: String, default: '' },
      documentUrl: { type: String, default: '' },
      submittedAt: { type: Date },
      reviewedAt: { type: Date },
      reviewNote: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
