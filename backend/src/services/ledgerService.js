const LedgerEntry = require('../models/LedgerEntry');
const Customer = require('../models/Customer');
const Garage = require('../models/Garage');
const Supplier = require('../models/Supplier');
const { PARTY_TYPES, LEDGER_ENTRY_TYPES } = require('../config/constants');
const { round2 } = require('../utils/currencyUtils');

/**
 * Get party model by type
 */
const getPartyModel = (partyType) => {
  switch (partyType) {
    case PARTY_TYPES.CUSTOMER:
      return Customer;
    case PARTY_TYPES.GARAGE:
      return Garage;
    case PARTY_TYPES.SUPPLIER:
      return Supplier;
    default:
      throw new Error(`Invalid party type: ${partyType}`);
  }
};

/**
 * Record a transaction in party's ledger and update summary stats.
 */
const recordLedgerEntry = async ({
  partyType,
  partyId,
  transactionDate = new Date(),
  entryType,
  referenceNumber,
  referenceId,
  referenceModel,
  debit = 0,
  credit = 0,
  notes = '',
}) => {
  const Model = getPartyModel(partyType);
  const party = await Model.findById(partyId);
  if (!party) throw new Error(`${partyType} not found for ID ${partyId}`);

  // Fetch previous ledger entries to determine running balance
  const lastEntry = await LedgerEntry.findOne({ partyId, partyType }).sort({ transactionDate: -1, createdAt: -1 });

  let previousBalance = lastEntry ? lastEntry.runningBalance : 0;
  let newRunningBalance = 0;

  if (partyType === PARTY_TYPES.SUPPLIER) {
    // For Supplier:
    // Purchase adds to payable (credit), Payment reduces payable (debit)
    newRunningBalance = round2(previousBalance + credit - debit);
  } else {
    // For Customer / Garage:
    // Sale adds to receivable (debit), Payment reduces receivable (credit)
    newRunningBalance = round2(previousBalance + debit - credit);
  }

  const entry = await LedgerEntry.create({
    partyType,
    partyId,
    transactionDate,
    entryType,
    referenceNumber,
    referenceId,
    referenceModel,
    debit: round2(debit),
    credit: round2(credit),
    runningBalance: newRunningBalance,
    notes,
  });

  // Update party summary stats
  await recalculatePartyStats(partyType, partyId);

  return entry;
};

/**
 * Recalculate summary stats for a party from scratch
 */
const recalculatePartyStats = async (partyType, partyId) => {
  const Model = getPartyModel(partyType);
  const entries = await LedgerEntry.find({ partyId, partyType }).sort({ transactionDate: 1, createdAt: 1 });

  let running = 0;
  let totalDebit = 0;
  let totalCredit = 0;

  for (const entry of entries) {
    totalDebit += entry.debit;
    totalCredit += entry.credit;

    if (partyType === PARTY_TYPES.SUPPLIER) {
      running = round2(running + entry.credit - entry.debit);
    } else {
      running = round2(running + entry.debit - entry.credit);
    }

    if (entry.runningBalance !== running) {
      entry.runningBalance = running;
      await entry.save();
    }
  }

  if (partyType === PARTY_TYPES.SUPPLIER) {
    await Model.findByIdAndUpdate(partyId, {
      totalPurchases: round2(totalCredit),
      totalPaid: round2(totalDebit),
      totalPending: round2(Math.max(0, running)),
      advanceBalance: round2(Math.max(0, -running)),
    });
  } else {
    await Model.findByIdAndUpdate(partyId, {
      totalSales: round2(totalDebit),
      totalPaid: round2(totalCredit),
      totalPending: round2(Math.max(0, running)),
      advanceBalance: round2(Math.max(0, -running)),
    });
  }
};

/**
 * Fetch party ledger entries with optional date filtering
 */
const getPartyLedger = async (partyType, partyId, startDate, endDate) => {
  const query = { partyType, partyId };
  if (startDate || endDate) {
    query.transactionDate = {};
    if (startDate) query.transactionDate.$gte = new Date(startDate);
    if (endDate) query.transactionDate.$lte = new Date(endDate);
  }

  return await LedgerEntry.find(query).sort({ transactionDate: 1, createdAt: 1 });
};

module.exports = {
  recordLedgerEntry,
  recalculatePartyStats,
  getPartyLedger,
};
