const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const Payment = require('../models/Payment');
const { getNextSequence } = require('../services/sequenceService');
const { recordLedgerEntry } = require('../services/ledgerService');
const { PAYMENT_STATUS, PAYMENT_METHODS, PARTY_TYPES, LEDGER_ENTRY_TYPES, DOCUMENT_STATUS } = require('../config/constants');
const { round2 } = require('../utils/currencyUtils');

const getPurchases = async (req, res, next) => {
  try {
    const { startDate, endDate, supplierId, paymentStatus, search } = req.query;
    const query = { status: { $ne: DOCUMENT_STATUS.VOID } };

    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) query.transactionDate.$gte = new Date(startDate);
      if (endDate) query.transactionDate.$lte = new Date(endDate);
    }

    if (supplierId) query.supplier = supplierId;
    if (paymentStatus) query.paymentStatus = paymentStatus;

    if (search) {
      query.$or = [
        { purchaseNumber: { $regex: search, $options: 'i' } },
        { supplierName: { $regex: search, $options: 'i' } },
        { supplierBillNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const purchases = await Purchase.find(query).sort({ transactionDate: -1, createdAt: -1 });
    res.json({ success: true, count: purchases.length, data: purchases });
  } catch (error) {
    next(error);
  }
};

const getPurchaseById = async (req, res, next) => {
  try {
    const purchase = await Purchase.findById(req.params.id);
    if (!purchase) return res.status(404).json({ success: false, message: 'Purchase not found' });
    res.json({ success: true, data: purchase });
  } catch (error) {
    next(error);
  }
};

const createPurchase = async (req, res, next) => {
  try {
    const {
      transactionDate,
      supplierId,
      supplierBillNumber,
      items,
      discount = 0,
      otherCharges = 0,
      paidAmount = 0,
      paymentMethod = PAYMENT_METHODS.BANK,
      notes,
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one product item is required' });
    }

    const supplier = await Supplier.findById(supplierId);
    if (!supplier) {
      return res.status(400).json({ success: false, message: 'Supplier not found' });
    }

    let subtotal = 0;
    let gstTotal = 0;
    const itemsToSave = [];

    for (const it of items) {
      const product = await Product.findById(it.product);
      if (!product) {
        return res.status(400).json({ success: false, message: `Product ${it.product} not found` });
      }

      const qty = Number(it.quantity) || 1;
      const rate = Number(it.purchaseRate) || product.purchasePrice;
      const gstPercent = it.gstPercent !== undefined ? Number(it.gstPercent) : product.gstPercent;
      const baseCost = round2(qty * rate);
      const gstAmount = round2(baseCost * (gstPercent / 100));
      const lineTotal = round2(baseCost + gstAmount);

      subtotal += baseCost;
      gstTotal += gstAmount;

      itemsToSave.push({
        product: product._id,
        sku: product.sku,
        name: product.name,
        quantity: qty,
        purchaseRate: rate,
        gstPercent,
        gstAmount,
        lineTotal,
      });
    }

    subtotal = round2(subtotal);
    gstTotal = round2(gstTotal);
    const grandTotal = round2(subtotal - Number(discount) + gstTotal + Number(otherCharges));
    const initialPaid = round2(Math.min(grandTotal, Number(paidAmount) || 0));
    const pendingAmount = round2(grandTotal - initialPaid);

    let paymentStatus = PAYMENT_STATUS.UNPAID;
    if (initialPaid >= grandTotal) {
      paymentStatus = PAYMENT_STATUS.PAID;
    } else if (initialPaid > 0) {
      paymentStatus = PAYMENT_STATUS.PARTIAL;
    }

    const purchaseNumber = await getNextSequence('purchase');
    const txDate = transactionDate ? new Date(transactionDate) : new Date();

    const purchase = await Purchase.create({
      purchaseNumber,
      transactionDate: txDate,
      supplier: supplier._id,
      supplierName: supplier.companyName || supplier.supplierName,
      supplierBillNumber,
      items: itemsToSave,
      subtotal,
      discount: Number(discount) || 0,
      gstTotal,
      otherCharges: Number(otherCharges) || 0,
      grandTotal,
      paidAmount: initialPaid,
      pendingAmount,
      paymentStatus,
      paymentMethod: initialPaid === 0 ? PAYMENT_METHODS.CREDIT : paymentMethod,
      notes,
      createdBy: req.user?._id,
    });

    // 1. Record Purchase in Supplier Ledger (Credit increases payable to supplier)
    await recordLedgerEntry({
      partyType: PARTY_TYPES.SUPPLIER,
      partyId: supplier._id,
      transactionDate: txDate,
      entryType: LEDGER_ENTRY_TYPES.PURCHASE,
      referenceNumber: purchaseNumber,
      referenceId: purchase._id,
      referenceModel: 'Purchase',
      debit: 0,
      credit: grandTotal,
      notes: `Purchase Bill ${supplierBillNumber || purchaseNumber} (${paymentStatus})`,
    });

    // 2. If upfront payment made to supplier:
    if (initialPaid > 0) {
      const paymentNumber = await getNextSequence('payment');
      await Payment.create({
        paymentNumber,
        paymentDate: txDate,
        partyType: PARTY_TYPES.SUPPLIER,
        partyId: supplier._id,
        partyName: purchase.supplierName,
        amount: initialPaid,
        paymentMethod,
        isAdvance: false,
        allocations: [
          {
            documentType: 'Purchase',
            documentId: purchase._id,
            documentNumber: purchaseNumber,
            allocatedAmount: initialPaid,
          },
        ],
        notes: `Upfront payment for purchase ${purchaseNumber}`,
        createdBy: req.user?._id,
      });

      // Debit reduces payable in supplier ledger
      await recordLedgerEntry({
        partyType: PARTY_TYPES.SUPPLIER,
        partyId: supplier._id,
        transactionDate: txDate,
        entryType: LEDGER_ENTRY_TYPES.PAYMENT,
        referenceNumber: paymentNumber,
        referenceId: purchase._id,
        referenceModel: 'Payment',
        debit: initialPaid,
        credit: 0,
        notes: `Paid on purchase via ${paymentMethod}`,
      });
    }

    res.status(201).json({ success: true, data: purchase });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPurchases,
  getPurchaseById,
  createPurchase,
};
