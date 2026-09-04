const Garage = require('../models/Garage');
const Sale = require('../models/Sale');
const { getPartyLedger, recalculatePartyStats } = require('../services/ledgerService');
const { PARTY_TYPES } = require('../config/constants');

const getGarages = async (req, res, next) => {
  try {
    const { search, hasPending, overLimit } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { garageName: { $regex: search, $options: 'i' } },
        { ownerName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    if (hasPending === 'true') {
      query.totalPending = { $gt: 0 };
    }

    let garages = await Garage.find(query).sort({ garageName: 1 });

    if (overLimit === 'true') {
      garages = garages.filter((g) => g.totalPending > g.creditLimit);
    }

    res.json({ success: true, count: garages.length, data: garages });
  } catch (error) {
    next(error);
  }
};

const getGarageById = async (req, res, next) => {
  try {
    const garage = await Garage.findById(req.params.id);
    if (!garage) return res.status(404).json({ success: false, message: 'Garage not found' });

    // Recalculate stats to ensure accuracy
    await recalculatePartyStats(PARTY_TYPES.GARAGE, garage._id);
    const updatedGarage = await Garage.findById(req.params.id);

    // Get invoices for garage
    const invoices = await Sale.find({ customer: garage._id, customerType: 'Garage' }).sort({ transactionDate: -1 }).limit(25);

    res.json({ success: true, data: { ...updatedGarage.toObject(), invoices } });
  } catch (error) {
    next(error);
  }
};

const createGarage = async (req, res, next) => {
  try {
    const garage = await Garage.create(req.body);
    res.status(201).json({ success: true, data: garage });
  } catch (error) {
    next(error);
  }
};

const updateGarage = async (req, res, next) => {
  try {
    const garage = await Garage.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!garage) return res.status(404).json({ success: false, message: 'Garage not found' });
    res.json({ success: true, data: garage });
  } catch (error) {
    next(error);
  }
};

const deleteGarage = async (req, res, next) => {
  try {
    const garage = await Garage.findByIdAndDelete(req.params.id);
    if (!garage) return res.status(404).json({ success: false, message: 'Garage not found' });
    res.json({ success: true, message: 'Garage deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const getGarageLedgerEntries = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const entries = await getPartyLedger(PARTY_TYPES.GARAGE, req.params.id, startDate, endDate);
    res.json({ success: true, count: entries.length, data: entries });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getGarages,
  getGarageById,
  createGarage,
  updateGarage,
  deleteGarage,
  getGarageLedgerEntries,
};
