const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
  {
    fromUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    toUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', default: null },
    type: { type: String, enum: ['flatmate', 'room'], default: 'flatmate' },
    status: {
      type: String,
      enum: ['interested', 'mutual', 'declined'],
      default: 'interested',
    },
    compatibilityScore: { type: Number, default: 0 },
    message: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Match', matchSchema);
