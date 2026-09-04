const mongoose = require('mongoose');
const { PARTY_TYPES, LEDGER_ENTRY_TYPES } = require('../config/constants');

const ledgerEntrySchema = new mongoose.Schema(
  {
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
    transactionDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    entryType: {
      type: String,
      enum: Object.values(LEDGER_ENTRY_TYPES),
      required: true,
    },
    referenceNumber: {
      type: String,
      required: true,
      trim: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    referenceModel: {
      type: String,
      enum: ['Sale', 'Purchase', 'Payment', 'SalesReturn', 'PurchaseReturn', 'Adjustment'],
      required: true,
    },
    debit: {
      type: Number,
      default: 0,
      min: 0,
    },
    credit: {
      type: Number,
      default: 0,
      min: 0,
    },
    runningBalance: {
      type: Number,
      required: true,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

ledgerEntrySchema.index({ partyId: 1, partyType: 1, transactionDate: 1 });
ledgerEntrySchema.index({ referenceNumber: 1 });

module.exports = mongoose.model('LedgerEntry', ledgerEntrySchema);
