const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Customer = require('../models/Customer');
const Garage = require('../models/Garage');
const Supplier = require('../models/Supplier');
const { getDateRangeBounds } = require('../utils/dateUtils');
const { calculateProfitBreakdown } = require('../services/profitEngine');
const { round2 } = require('../utils/currencyUtils');
const { DOCUMENT_STATUS, PARTY_TYPES } = require('../config/constants');

// Profit & Loss Report
const getProfitLossReport = async (req, res, next) => {
  try {
    const { preset = 'thisMonth', startDate, endDate } = req.query;
    const { start, end } = getDateRangeBounds(preset, startDate, endDate);

    const sales = await Sale.find({
      transactionDate: { $gte: start, $lte: end },
      status: { $ne: DOCUMENT_STATUS.VOID },
    }).sort({ transactionDate: 1 });

    const expenses = await Expense.find({
      transactionDate: { $gte: start, $lte: end },
    }).sort({ transactionDate: 1 });

    const breakdown = calculateProfitBreakdown(sales, expenses);

    res.json({
      success: true,
      data: {
        dateRange: { start, end, preset },
        ...breakdown,
        sales,
        expenses,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Cash & Payment Reconciliation Summary
const getCashSummaryReport = async (req, res, next) => {
  try {
    const { date, openingCash = 0 } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    const dayStart = new Date(targetDate.setHours(0, 0, 0, 0));
    const dayEnd = new Date(targetDate.setHours(23, 59, 59, 999));

    // Cash payments from customers & garages
    const customerPayments = await Payment.find({
      paymentDate: { $gte: dayStart, $lte: dayEnd },
      partyType: { $in: [PARTY_TYPES.CUSTOMER, PARTY_TYPES.GARAGE] },
    });

    // Cash payments made to suppliers
    const supplierPayments = await Payment.find({
      paymentDate: { $gte: dayStart, $lte: dayEnd },
      partyType: PARTY_TYPES.SUPPLIER,
    });

    // Expenses
    const expenses = await Expense.find({
      transactionDate: { $gte: dayStart, $lte: dayEnd },
    });

    // Inflows by method
    let cashInflow = 0;
    let upiInflow = 0;
    let cardInflow = 0;
    let bankInflow = 0;
    let chequeInflow = 0;

    for (const p of customerPayments) {
      if (p.paymentMethod === 'CASH') cashInflow += p.amount;
      else if (p.paymentMethod === 'UPI') upiInflow += p.amount;
      else if (p.paymentMethod === 'CARD') cardInflow += p.amount;
      else if (p.paymentMethod === 'BANK') bankInflow += p.amount;
      else if (p.paymentMethod === 'CHEQUE') chequeInflow += p.amount;
    }

    // Cash Outflows
    let cashExpenses = 0;
    let otherExpenses = 0;
    for (const e of expenses) {
      if (e.paymentMethod === 'CASH') cashExpenses += e.amount;
      else otherExpenses += e.amount;
    }

    let supplierCashOutflow = 0;
    let supplierOtherOutflow = 0;
    for (const sp of supplierPayments) {
      if (sp.paymentMethod === 'CASH') supplierCashOutflow += sp.amount;
      else supplierOtherOutflow += sp.amount;
    }

    const openCashNum = Number(openingCash) || 0;
    const totalCashIn = round2(cashInflow);
    const totalCashOut = round2(cashExpenses + supplierCashOutflow);
    const closingCash = round2(openCashNum + totalCashIn - totalCashOut);

    res.json({
      success: true,
      data: {
        date: dayStart,
        openingCash: round2(openCashNum),
        cashSalesAndCollections: totalCashIn,
        cashExpenses: round2(cashExpenses),
        supplierCashPayments: round2(supplierCashOutflow),
        totalCashOutflow: totalCashOut,
        closingCash,
        collectionsByMethod: {
          cash: totalCashIn,
          upi: round2(upiInflow),
          card: round2(cardInflow),
          bank: round2(bankInflow),
          cheque: round2(chequeInflow),
          total: round2(totalCashIn + upiInflow + cardInflow + bankInflow + chequeInflow),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Outstanding Balances Report
const getOutstandingReport = async (req, res, next) => {
  try {
    const customers = await Customer.find({ totalPending: { $gt: 0 } }).sort({ totalPending: -1 });
    const garages = await Garage.find({ totalPending: { $gt: 0 } }).sort({ totalPending: -1 });
    const suppliers = await Supplier.find({ totalPending: { $gt: 0 } }).sort({ totalPending: -1 });

    const totalCustomerPending = round2(customers.reduce((acc, c) => acc + c.totalPending, 0));
    const totalGaragePending = round2(garages.reduce((acc, g) => acc + g.totalPending, 0));
    const totalSupplierPayable = round2(suppliers.reduce((acc, s) => acc + s.totalPending, 0));

    res.json({
      success: true,
      data: {
        totalCustomerPending,
        totalGaragePending,
        totalReceivable: round2(totalCustomerPending + totalGaragePending),
        totalSupplierPayable,
        customers,
        garages,
        suppliers,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Sales Report
const getSalesReport = async (req, res, next) => {
  try {
    const { preset = 'thisMonth', startDate, endDate } = req.query;
    const { start, end } = getDateRangeBounds(preset, startDate, endDate);

    const sales = await Sale.find({
      transactionDate: { $gte: start, $lte: end },
      status: { $ne: DOCUMENT_STATUS.VOID },
    }).sort({ transactionDate: -1 });

    const totalSales = round2(sales.reduce((acc, s) => acc + s.grandTotal, 0));
    const totalCost = round2(sales.reduce((acc, s) => acc + s.totalCost, 0));
    const totalProfit = round2(sales.reduce((acc, s) => acc + s.grossProfit, 0));

    res.json({
      success: true,
      data: {
        count: sales.length,
        totalSales,
        totalCost,
        totalProfit,
        sales,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Purchases Report
const getPurchaseReport = async (req, res, next) => {
  try {
    const { preset = 'thisMonth', startDate, endDate } = req.query;
    const { start, end } = getDateRangeBounds(preset, startDate, endDate);

    const purchases = await Purchase.find({
      transactionDate: { $gte: start, $lte: end },
      status: { $ne: DOCUMENT_STATUS.VOID },
    }).sort({ transactionDate: -1 });

    const totalPurchases = round2(purchases.reduce((acc, p) => acc + p.grandTotal, 0));
    const totalPaid = round2(purchases.reduce((acc, p) => acc + p.paidAmount, 0));
    const totalPending = round2(purchases.reduce((acc, p) => acc + p.pendingAmount, 0));

    res.json({
      success: true,
      data: {
        count: purchases.length,
        totalPurchases,
        totalPaid,
        totalPending,
        purchases,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfitLossReport,
  getCashSummaryReport,
  getOutstandingReport,
  getSalesReport,
  getPurchaseReport,
};
