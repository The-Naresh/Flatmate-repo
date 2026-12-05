const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', default: null },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    type: {
      type: String,
      enum: ['deposit', 'rent', 'booking_hold'],
      default: 'deposit',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    transactionRef: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
