const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    location: {
      city: { type: String, required: true, trim: true },
      area: { type: String, required: true, trim: true },
      address: { type: String, default: '' },
      lat: { type: Number },
      lng: { type: Number },
    },
    rent: { type: Number, required: true, min: 0 },
    deposit: { type: Number, required: true, min: 0 },
    roomType: {
      type: String,
      enum: ['Private Room', 'Shared Room', 'Studio', 'Entire Flat'],
      required: true,
    },
    facilities: [{ type: String }],
    photos: [{ type: String }],
    availableFrom: { type: String, default: '' },
    isAvailable: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Room', roomSchema);
