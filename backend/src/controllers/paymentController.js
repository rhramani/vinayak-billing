const Payment = require('../models/Payment');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Customer = require('../models/Customer');
const Garage = require('../models/Garage');
const Supplier = require('../models/Supplier');
const { getNextSequence } = require('../services/sequenceService');
const { processPaymentAndAllocations } = require('../services/paymentAllocationService');
const { PAYMENT_STATUS, PARTY_TYPES } = require('../config/constants');

const getPayments = async (req, res, next) => {
  try {
    const { startDate, endDate, partyType, partyId, paymentMethod } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) query.paymentDate.$gte = new Date(startDate);
      if (endDate) query.paymentDate.$lte = new Date(endDate);
    }

    if (partyType) query.partyType = partyType;
    if (partyId) query.partyId = partyId;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    const payments = await Payment.find(query).sort({ paymentDate: -1, createdAt: -1 });
    res.json({ success: true, count: payments.length, data: payments });
  } catch (error) {
    next(error);
  }
};

const createPayment = async (req, res, next) => {
  try {
    const {
      paymentDate,
      partyType,
      partyId,
      amount,
      paymentMethod,
      referenceNumber,
      allocations = [],
      notes,
    } = req.body;

    if (!partyType || !partyId || !amount || !paymentMethod) {
      return res.status(400).json({ success: false, message: 'Party, amount, and payment method are required' });
    }

    let partyName = '';
    if (partyType === PARTY_TYPES.CUSTOMER) {
      const c = await Customer.findById(partyId);
      if (!c) return res.status(400).json({ success: false, message: 'Customer not found' });
      partyName = c.name;
    } else if (partyType === PARTY_TYPES.GARAGE) {
      const g = await Garage.findById(partyId);
      if (!g) return res.status(400).json({ success: false, message: 'Garage not found' });
      partyName = g.garageName;
    } else if (partyType === PARTY_TYPES.SUPPLIER) {
      const s = await Supplier.findById(partyId);
      if (!s) return res.status(400).json({ success: false, message: 'Supplier not found' });
      partyName = s.companyName || s.supplierName;
    }

    const paymentNumber = await getNextSequence('payment');
    const payment = await processPaymentAndAllocations({
      paymentNumber,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      partyType,
      partyId,
      partyName,
      amount: Number(amount),
      paymentMethod,
      referenceNumber,
      allocations,
      notes,
      userId: req.user?._id,
    });

    res.status(201).json({ success: true, data: payment });
  } catch (error) {
    next(error);
  }
};

const getUnpaidDocuments = async (req, res, next) => {
  try {
    const { partyType, partyId } = req.query;
    if (!partyType || !partyId) {
      return res.status(400).json({ success: false, message: 'partyType and partyId are required' });
    }

    if (partyType === PARTY_TYPES.SUPPLIER) {
      const purchases = await Purchase.find({
        supplier: partyId,
        paymentStatus: { $in: [PAYMENT_STATUS.UNPAID, PAYMENT_STATUS.PARTIAL] },
        status: { $ne: 'VOID' },
      }).sort({ transactionDate: 1 });

      return res.json({ success: true, count: purchases.length, data: purchases });
    } else {
      const sales = await Sale.find({
        customerType: partyType,
        customer: partyId,
        paymentStatus: { $in: [PAYMENT_STATUS.UNPAID, PAYMENT_STATUS.PARTIAL] },
        status: { $ne: 'VOID' },
      }).sort({ transactionDate: 1 });

      return res.json({ success: true, count: sales.length, data: sales });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPayments,
  createPayment,
  getUnpaidDocuments,
};
