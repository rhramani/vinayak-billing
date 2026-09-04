const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const { getPartyLedger, recalculatePartyStats } = require('../services/ledgerService');
const { PARTY_TYPES } = require('../config/constants');

const getSuppliers = async (req, res, next) => {
  try {
    const { search, hasPending } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { supplierName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    if (hasPending === 'true') {
      query.totalPending = { $gt: 0 };
    }

    const suppliers = await Supplier.find(query).sort({ companyName: 1 });
    res.json({ success: true, count: suppliers.length, data: suppliers });
  } catch (error) {
    next(error);
  }
};

const getSupplierById = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });

    // Recalculate stats to ensure accuracy
    await recalculatePartyStats(PARTY_TYPES.SUPPLIER, supplier._id);
    const updatedSupplier = await Supplier.findById(req.params.id);

    // Get purchase bills
    const purchases = await Purchase.find({ supplier: supplier._id }).sort({ transactionDate: -1 }).limit(25);

    res.json({ success: true, data: { ...updatedSupplier.toObject(), purchases } });
  } catch (error) {
    next(error);
  }
};

const createSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.create(req.body);
    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    res.json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

const deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    res.json({ success: true, message: 'Supplier deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const getSupplierLedgerEntries = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const entries = await getPartyLedger(PARTY_TYPES.SUPPLIER, req.params.id, startDate, endDate);
    res.json({ success: true, count: entries.length, data: entries });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierLedgerEntries,
};
