const mongoose = require('mongoose');

const garageSchema = new mongoose.Schema(
  {
    garageName: {
      type: String,
      required: [true, 'Garage name is required'],
      trim: true,
    },
    ownerName: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
    },
    whatsapp: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    address: {
      type: String,
      trim: true,
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
    },
    creditLimit: {
      type: Number,
      default: 50000,
    },
    paymentTerms: {
      type: String,
      default: 'Net 15 Days',
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    totalSales: {
      type: Number,
      default: 0,
    },
    totalPaid: {
      type: Number,
      default: 0,
    },
    totalPending: {
      type: Number,
      default: 0,
    },
    advanceBalance: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

garageSchema.index({ garageName: 'text', ownerName: 'text', phone: 'text' });

module.exports = mongoose.model('Garage', garageSchema);
