const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Garage = require('../models/Garage');
const Payment = require('../models/Payment');
const { getNextSequence } = require('../services/sequenceService');
const { calculateInvoiceTotals } = require('../services/profitEngine');
const { recordLedgerEntry } = require('../services/ledgerService');
const { PAYMENT_STATUS, PAYMENT_METHODS, LEDGER_ENTRY_TYPES, DOCUMENT_STATUS } = require('../config/constants');
const { round2 } = require('../utils/currencyUtils');

const getSales = async (req, res, next) => {
  try {
    const { startDate, endDate, customerType, customerId, paymentStatus, search } = req.query;
    const query = { status: { $ne: DOCUMENT_STATUS.VOID } };

    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) query.transactionDate.$gte = new Date(startDate);
      if (endDate) query.transactionDate.$lte = new Date(endDate);
    }

    if (customerType) query.customerType = customerType;
    if (customerId) query.customer = customerId;
    if (paymentStatus) query.paymentStatus = paymentStatus;

    if (search) {
      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { vehicleNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const sales = await Sale.find(query).sort({ transactionDate: -1, createdAt: -1 });
    res.json({ success: true, count: sales.length, data: sales });
  } catch (error) {
    next(error);
  }
};

const getSaleById = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) return res.status(404).json({ success: false, message: 'Sale invoice not found' });
    res.json({ success: true, data: sale });
  } catch (error) {
    next(error);
  }
};

const createSale = async (req, res, next) => {
  try {
    const {
      transactionDate,
      customerType,
      customerId,
      customerName,
      customerPhone,
      vehicleNumber,
      vehicleBrand,
      vehicleModel,
      items,
      discountTotal = 0,
      labourTotal = 0,
      otherCharges = 0,
      paidAmount = 0,
      paymentMethod = PAYMENT_METHODS.CASH,
      referenceNumber = '',
      notes,
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one product item is required' });
    }

    // Verify customer exists
    let partyDoc;
    if (customerType === 'Customer') {
      partyDoc = await Customer.findById(customerId);
    } else {
      partyDoc = await Garage.findById(customerId);
    }

    if (!partyDoc) {
      return res.status(400).json({ success: false, message: `${customerType} not found` });
    }

    // Prepare items with snapshots
    const itemsToProcess = [];
    for (const it of items) {
      const product = await Product.findById(it.product);
      if (!product) {
        return res.status(400).json({ success: false, message: `Product ${it.product} not found` });
      }

      itemsToProcess.push({
        product: product._id,
        sku: product.sku,
        name: product.name,
        quantity: Number(it.quantity) || 1,
        // Snapshot purchase price: either explicitly passed or product's default master price
        purchasePrice: it.purchasePrice !== undefined ? Number(it.purchasePrice) : product.purchasePrice,
        sellingPrice: it.sellingPrice !== undefined ? Number(it.sellingPrice) : product.sellingPrice,
        labour: Number(it.labour) || 0,
        discount: Number(it.discount) || 0,
        otherCost: Number(it.otherCost) || 0,
        gstPercent: it.gstPercent !== undefined ? Number(it.gstPercent) : product.gstPercent,
      });
    }

    // Calculate totals & gross profit using profit engine
    const invoiceCalculations = calculateInvoiceTotals(itemsToProcess, {
      discountTotal,
      labourTotal,
      otherCharges,
    });

    const grandTotal = invoiceCalculations.grandTotal;
    const initialPaid = round2(Math.min(grandTotal, Number(paidAmount) || 0));
    const balanceAmount = round2(grandTotal - initialPaid);

    let paymentStatus = PAYMENT_STATUS.UNPAID;
    if (initialPaid >= grandTotal) {
      paymentStatus = PAYMENT_STATUS.PAID;
    } else if (initialPaid > 0) {
      paymentStatus = PAYMENT_STATUS.PARTIAL;
    }

    const invoiceNumber = await getNextSequence('sale');
    const txDate = transactionDate ? new Date(transactionDate) : new Date();

    const sale = await Sale.create({
      invoiceNumber,
      transactionDate: txDate,
      customerType,
      customer: partyDoc._id,
      customerName: customerName || partyDoc.name || partyDoc.garageName,
      customerPhone: customerPhone || partyDoc.phone,
      vehicleNumber,
      vehicleBrand,
      vehicleModel,
      items: invoiceCalculations.items,
      subtotal: invoiceCalculations.subtotal,
      discountTotal: invoiceCalculations.discountTotal,
      labourTotal: invoiceCalculations.labourTotal,
      gstTotal: invoiceCalculations.gstTotal,
      otherCharges: invoiceCalculations.otherCharges,
      grandTotal,
      totalCost: invoiceCalculations.totalCost,
      grossProfit: invoiceCalculations.grossProfit,
      paidAmount: initialPaid,
      balanceAmount,
      paymentStatus,
      paymentMethod: initialPaid === 0 ? PAYMENT_METHODS.CREDIT : paymentMethod,
      notes,
      createdBy: req.user?._id,
    });

    // 1. Record Sale Debit in Ledger (Debiting customer account increases what they owe us)
    await recordLedgerEntry({
      partyType: customerType,
      partyId: partyDoc._id,
      transactionDate: txDate,
      entryType: LEDGER_ENTRY_TYPES.SALE,
      referenceNumber: invoiceNumber,
      referenceId: sale._id,
      referenceModel: 'Sale',
      debit: grandTotal,
      credit: 0,
      notes: `Invoice ${invoiceNumber} created (${paymentStatus})`,
    });

    // 2. If upfront payment made, record Payment Credit in Ledger and Payment record
    if (initialPaid > 0) {
      const paymentNumber = await getNextSequence('payment');
      await Payment.create({
        paymentNumber,
        paymentDate: txDate,
        partyType: customerType,
        partyId: partyDoc._id,
        partyName: sale.customerName,
        amount: initialPaid,
        paymentMethod,
        referenceNumber,
        isAdvance: false,
        allocations: [
          {
            documentType: 'Sale',
            documentId: sale._id,
            documentNumber: invoiceNumber,
            allocatedAmount: initialPaid,
          },
        ],
        notes: `Initial payment for invoice ${invoiceNumber}`,
        createdBy: req.user?._id,
      });

      await recordLedgerEntry({
        partyType: customerType,
        partyId: partyDoc._id,
        transactionDate: txDate,
        entryType: LEDGER_ENTRY_TYPES.PAYMENT,
        referenceNumber: paymentNumber,
        referenceId: sale._id,
        referenceModel: 'Payment',
        debit: 0,
        credit: initialPaid,
        notes: `Paid at billing via ${paymentMethod}`,
      });
    }

    res.status(201).json({ success: true, data: sale });
  } catch (error) {
    next(error);
  }
};

const voidSale = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) return res.status(404).json({ success: false, message: 'Sale not found' });
    if (sale.status === DOCUMENT_STATUS.VOID) {
      return res.status(400).json({ success: false, message: 'Sale is already voided' });
    }

    sale.status = DOCUMENT_STATUS.VOID;
    await sale.save();

    // Record adjustment entry in ledger to cancel invoice debt
    await recordLedgerEntry({
      partyType: sale.customerType,
      partyId: sale.customer,
      transactionDate: new Date(),
      entryType: LEDGER_ENTRY_TYPES.ADJUSTMENT,
      referenceNumber: `VOID-${sale.invoiceNumber}`,
      referenceId: sale._id,
      referenceModel: 'Sale',
      debit: 0,
      credit: sale.grandTotal,
      notes: `Invoice ${sale.invoiceNumber} voided/cancelled: ${req.body.reason || 'User cancelled'}`,
    });

    res.json({ success: true, message: 'Invoice voided and ledger adjusted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSales,
  getSaleById,
  createSale,
  voidSale,
};
