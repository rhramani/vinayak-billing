const mongoose = require('mongoose');
const { PAYMENT_METHODS, PARTY_TYPES } = require('../config/constants');

const allocationSchema = new mongoose.Schema(
  {
    documentType: {
      type: String,
      enum: ['Sale', 'Purchase'],
      required: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'allocations.documentType',
      required: true,
    },
    documentNumber: {
      type: String,
      required: true,
    },
    allocatedAmount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

const paymentSchema = new mongoose.Schema(
  {
    paymentNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    paymentDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    partyType: {
      type: String,
      enum: Object.values(PARTY_TYPES),
      required: true,
    },
    partyId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'partyType',
    },
    partyName: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Payment amount must be greater than 0'],
    },
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: true,
    },
    referenceNumber: {
      type: String,
      trim: true,
    },
    isAdvance: {
      type: Boolean,
      default: false,
    },
    unallocatedAmount: {
      type: Number,
      default: 0,
    },
    allocations: [allocationSchema],
    notes: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ paymentDate: 1 });
paymentSchema.index({ partyId: 1, partyType: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
