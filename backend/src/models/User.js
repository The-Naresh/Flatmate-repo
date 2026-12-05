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
    drinking: {
      type: String,
      enum: ['Never', 'Social', 'Regular'],
      default: 'Social',
    },
    pets: {
      type: String,
      enum: ['No Pets', 'Pet Friendly', 'Has Pets'],
      default: 'Pet Friendly',
    },
    foodPreference: {
      type: String,
      enum: ['Vegetarian', 'Vegan', 'Non-Veg', 'Flexible'],
      default: 'Flexible',
    },
    workSchedule: {
      type: String,
      enum: ['WFH', 'Hybrid', 'Office', 'Student'],
      default: 'Hybrid',
    },
    guests: {
      type: String,
      enum: ['Rarely', 'Occasionally', 'Often'],
      default: 'Occasionally',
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
    phone: { type: String, default: '' },
    age: { type: Number, min: 18, max: 100 },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Non-binary', 'Prefer not to say', ''],
      default: '',
    },
    occupation: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 600 },
    location: {
      city: { type: String, default: '' },
      area: { type: String, default: '' },
      address: { type: String, default: '' },
      lat: { type: Number },
      lng: { type: Number },
    },
    budget: {
      min: { type: Number, default: 500 },
      max: { type: Number, default: 1500 },
    },
    lifestyle: { type: lifestyleSchema, default: () => ({}) },
    lookingForFlatmate: { type: Boolean, default: true },
    verification: {
      status: {
        type: String,
        enum: ['unverified', 'pending', 'verified', 'rejected'],
        default: 'unverified',
      },
      documentType: { type: String, default: '' },
      documentNumber: { type: String, default: '' },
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
