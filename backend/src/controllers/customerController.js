const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const { getPartyLedger, recalculatePartyStats } = require('../services/ledgerService');
const { PARTY_TYPES } = require('../config/constants');

const getCustomers = async (req, res, next) => {
  try {
    const { search, hasPending } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { 'vehicles.vehicleNumber': { $regex: search, $options: 'i' } },
      ];
    }

    if (hasPending === 'true') {
      query.totalPending = { $gt: 0 };
    }

    const customers = await Customer.find(query).sort({ name: 1 });
    res.json({ success: true, count: customers.length, data: customers });
  } catch (error) {
    next(error);
  }
};

const getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    // Ensure stats are up-to-date
    await recalculatePartyStats(PARTY_TYPES.CUSTOMER, customer._id);
    const updatedCustomer = await Customer.findById(req.params.id);

    // Also get last 10 invoices
    const invoices = await Sale.find({ customer: customer._id, customerType: 'Customer' }).sort({ transactionDate: -1 }).limit(20);

    res.json({ success: true, data: { ...updatedCustomer.toObject(), invoices } });
  } catch (error) {
    next(error);
  }
};

const createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create(req.body);
    res.status(201).json({ success: true, data: customer });
  } catch (error) {
    next(error);
  }
};

const updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.json({ success: true, data: customer });
  } catch (error) {
    next(error);
  }
};

const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.json({ success: true, message: 'Customer deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const getCustomerLedgerEntries = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const entries = await getPartyLedger(PARTY_TYPES.CUSTOMER, req.params.id, startDate, endDate);
    res.json({ success: true, count: entries.length, data: entries });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerLedgerEntries,
};
