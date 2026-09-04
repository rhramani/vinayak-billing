const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Customer = require('../models/Customer');
const Garage = require('../models/Garage');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const { getDateRangeBounds } = require('../utils/dateUtils');
const { calculateProfitBreakdown } = require('../services/profitEngine');
const { round2 } = require('../utils/currencyUtils');
const { PAYMENT_STATUS, DOCUMENT_STATUS, PARTY_TYPES } = require('../config/constants');

const getDashboardKPIs = async (req, res, next) => {
  try {
    const { preset = 'today', startDate, endDate } = req.query;
    const { start, end } = getDateRangeBounds(preset, startDate, endDate);

    // Filter Sales by transactionDate
    const sales = await Sale.find({
      transactionDate: { $gte: start, $lte: end },
      status: { $ne: DOCUMENT_STATUS.VOID },
    });

    // Filter Expenses by transactionDate
    const expenses = await Expense.find({
      transactionDate: { $gte: start, $lte: end },
    });

    // Filter Payments by paymentDate
    const payments = await Payment.find({
      paymentDate: { $gte: start, $lte: end },
      partyType: { $in: [PARTY_TYPES.CUSTOMER, PARTY_TYPES.GARAGE] },
    });

    // Sales KPIs
    const totalSales = round2(sales.reduce((sum, s) => sum + s.grandTotal, 0));
    const invoiceCount = sales.length;
    const paidSales = round2(sales.filter((s) => s.paymentStatus === PAYMENT_STATUS.PAID).reduce((sum, s) => sum + s.grandTotal, 0));
    const creditSales = round2(sales.filter((s) => s.paymentStatus !== PAYMENT_STATUS.PAID).reduce((sum, s) => sum + s.balanceAmount, 0));

    // Profit & Loss calculation (from profit engine)
    const profitBreakdown = calculateProfitBreakdown(sales, expenses);

    // Receivables (all active pending)
    const customers = await Customer.find({ isActive: true });
    const garages = await Garage.find({ isActive: true });
    const customerPending = round2(customers.reduce((sum, c) => sum + (c.totalPending || 0), 0));
    const garagePending = round2(garages.reduce((sum, g) => sum + (g.totalPending || 0), 0));
    const totalReceivable = round2(customerPending + garagePending);

    // Payables (all active pending to suppliers)
    const suppliers = await Supplier.find({ isActive: true });
    const supplierPending = round2(suppliers.reduce((sum, s) => sum + (s.totalPending || 0), 0));
    const totalPayable = supplierPending;

    // Payment collection breakdown in period
    let cashReceived = 0;
    let upiReceived = 0;
    let cardReceived = 0;
    let bankReceived = 0;
    let chequeReceived = 0;

    for (const p of payments) {
      if (p.paymentMethod === 'CASH') cashReceived += p.amount;
      else if (p.paymentMethod === 'UPI') upiReceived += p.amount;
      else if (p.paymentMethod === 'CARD') cardReceived += p.amount;
      else if (p.paymentMethod === 'BANK') bankReceived += p.amount;
      else if (p.paymentMethod === 'CHEQUE') chequeReceived += p.amount;
    }

    const totalReceived = round2(cashReceived + upiReceived + cardReceived + bankReceived + chequeReceived);

    // Expense categories breakdown
    const expenseCategoryMap = {};
    for (const e of expenses) {
      expenseCategoryMap[e.categoryName] = (expenseCategoryMap[e.categoryName] || 0) + e.amount;
    }
    const expenseCategoryBreakdown = Object.keys(expenseCategoryMap).map((name) => ({
      category: name,
      amount: round2(expenseCategoryMap[name]),
    }));

    // Daily Sales & Profit Trend (last 7 days)
    const trendDays = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d.setHours(0, 0, 0, 0));
      const dayEnd = new Date(d.setHours(23, 59, 59, 999));

      const daySales = await Sale.find({
        transactionDate: { $gte: dayStart, $lte: dayEnd },
        status: { $ne: DOCUMENT_STATUS.VOID },
      });
      const dayExpenses = await Expense.find({
        transactionDate: { $gte: dayStart, $lte: dayEnd },
      });

      const dayProfit = calculateProfitBreakdown(daySales, dayExpenses);
      const dayLabel = dayStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

      trendDays.push({
        date: dayLabel,
        sales: round2(daySales.reduce((sum, s) => sum + s.grandTotal, 0)),
        grossProfit: dayProfit.grossProfit,
        expenses: dayProfit.totalExpenses,
        netProfit: dayProfit.netProfit,
      });
    }

    // Alerts
    const highPendingGarages = garages.filter((g) => g.totalPending > 0).sort((a, b) => b.totalPending - a.totalPending).slice(0, 5);
    const highPendingCustomers = customers.filter((c) => c.totalPending > 0).sort((a, b) => b.totalPending - a.totalPending).slice(0, 5);

    res.json({
      success: true,
      data: {
        dateRange: { start, end, preset },
        sales: {
          totalSales,
          invoiceCount,
          paidSales,
          creditSales,
        },
        profit: {
          salesRevenue: profitBreakdown.salesRevenue,
          productCost: profitBreakdown.productCost,
          labourIncome: profitBreakdown.labourIncome,
          discounts: profitBreakdown.discounts,
          otherCharges: profitBreakdown.otherCharges,
          grossProfit: profitBreakdown.grossProfit,
          totalExpenses: profitBreakdown.totalExpenses,
          netProfit: profitBreakdown.netProfit,
          isLoss: profitBreakdown.isLoss,
        },
        receivables: {
          customerPending,
          garagePending,
          totalReceivable,
        },
        payables: {
          supplierPending,
          totalPayable,
        },
        payments: {
          cashReceived: round2(cashReceived),
          upiReceived: round2(upiReceived),
          cardReceived: round2(cardReceived),
          bankReceived: round2(bankReceived),
          chequeReceived: round2(chequeReceived),
          totalReceived,
        },
        expenses: {
          totalExpenses: profitBreakdown.totalExpenses,
          categoryBreakdown: expenseCategoryBreakdown,
        },
        trends: trendDays,
        alerts: {
          highPendingGarages,
          highPendingCustomers,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const getProfitDrilldown = async (req, res, next) => {
  try {
    const { preset = 'today', startDate, endDate } = req.query;
    const { start, end } = getDateRangeBounds(preset, startDate, endDate);

    const sales = await Sale.find({
      transactionDate: { $gte: start, $lte: end },
      status: { $ne: DOCUMENT_STATUS.VOID },
    }).sort({ transactionDate: -1 });

    const expenses = await Expense.find({
      transactionDate: { $gte: start, $lte: end },
    }).sort({ transactionDate: -1 });

    const breakdown = calculateProfitBreakdown(sales, expenses);

    res.json({
      success: true,
      data: {
        dateRange: { start, end, preset },
        summary: breakdown,
        invoices: sales.map((s) => ({
          _id: s._id,
          invoiceNumber: s.invoiceNumber,
          transactionDate: s.transactionDate,
          customerName: s.customerName,
          customerType: s.customerType,
          grandTotal: s.grandTotal,
          totalCost: s.totalCost,
          labourTotal: s.labourTotal,
          discountTotal: s.discountTotal,
          grossProfit: s.grossProfit,
        })),
        expenses: expenses.map((e) => ({
          _id: e._id,
          expenseNumber: e.expenseNumber,
          transactionDate: e.transactionDate,
          categoryName: e.categoryName,
          description: e.description,
          amount: e.amount,
          paymentMethod: e.paymentMethod,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardKPIs,
  getProfitDrilldown,
};
