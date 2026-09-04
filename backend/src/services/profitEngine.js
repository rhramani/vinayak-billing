const { round2 } = require('../utils/currencyUtils');

/**
 * Calculates item-level financials and profit.
 * Preserves snapshot of purchasePrice and sellingPrice.
 */
const calculateItemProfit = (item) => {
  const quantity = Number(item.quantity) || 1;
  const purchasePrice = Number(item.purchasePrice) || 0;
  const sellingPrice = Number(item.sellingPrice) || 0;
  const labour = Number(item.labour) || 0;
  const discount = Number(item.discount) || 0;
  const otherCost = Number(item.otherCost) || 0;
  const gstPercent = Number(item.gstPercent) || 0;

  const itemCost = round2(quantity * purchasePrice);
  const baseSelling = round2(quantity * sellingPrice);
  const taxableOrNet = round2(baseSelling + labour - discount);
  const gstAmount = round2(taxableOrNet * (gstPercent / 100));
  const lineTotal = round2(taxableOrNet + gstAmount);

  // Item Gross Profit: (Selling Revenue - Purchase Cost) + Labour Income - Discounts - Other Direct Costs
  const profit = round2((baseSelling - itemCost) + labour - discount - otherCost);

  return {
    quantity,
    purchasePrice,
    sellingPrice,
    labour,
    discount,
    otherCost,
    gstPercent,
    gstAmount,
    lineTotal,
    profit,
    itemCost,
    baseSelling,
  };
};

/**
 * Calculates invoice-level totals and gross profit from an array of items and header adjustments.
 */
const calculateInvoiceTotals = (rawItems = [], headerAdjustments = {}) => {
  const calculatedItems = rawItems.map((item) => {
    const calc = calculateItemProfit(item);
    return {
      product: item.product,
      sku: item.sku,
      name: item.name,
      ...calc,
    };
  });

  const subtotal = round2(calculatedItems.reduce((acc, it) => acc + it.baseSelling, 0));
  const itemsDiscount = round2(calculatedItems.reduce((acc, it) => acc + it.discount, 0));
  const itemsLabour = round2(calculatedItems.reduce((acc, it) => acc + it.labour, 0));
  const itemsCost = round2(calculatedItems.reduce((acc, it) => acc + it.itemCost, 0));
  const itemsOtherCost = round2(calculatedItems.reduce((acc, it) => acc + it.otherCost, 0));
  const itemsGst = round2(calculatedItems.reduce((acc, it) => acc + it.gstAmount, 0));

  const additionalDiscount = Number(headerAdjustments.discountTotal) || 0;
  const additionalLabour = Number(headerAdjustments.labourTotal) || 0;
  const otherCharges = Number(headerAdjustments.otherCharges) || 0;

  const discountTotal = round2(itemsDiscount + additionalDiscount);
  const labourTotal = round2(itemsLabour + additionalLabour);
  const totalCost = itemsCost;
  const gstTotal = itemsGst;

  // Grand total payable by customer
  const grandTotal = round2(subtotal - discountTotal + labourTotal + gstTotal + otherCharges);

  // Gross Profit for invoice:
  // (Selling Revenue - Total Product Cost) + Labour Income - Discounts - Other Direct Costs
  const grossProfit = round2((subtotal - totalCost) + labourTotal - discountTotal - itemsOtherCost);

  return {
    items: calculatedItems,
    subtotal,
    discountTotal,
    labourTotal,
    gstTotal,
    otherCharges,
    grandTotal,
    totalCost,
    grossProfit,
  };
};

/**
 * Calculates net profit and transparent breakdown for a set of sales and expenses over any period.
 */
const calculateProfitBreakdown = (sales = [], expenses = []) => {
  const totalSalesRevenue = round2(sales.reduce((acc, s) => acc + (s.subtotal || 0), 0));
  const totalProductCost = round2(sales.reduce((acc, s) => acc + (s.totalCost || 0), 0));
  const totalLabourIncome = round2(sales.reduce((acc, s) => acc + (s.labourTotal || 0), 0));
  const totalDiscounts = round2(sales.reduce((acc, s) => acc + (s.discountTotal || 0), 0));
  const totalOtherCharges = round2(sales.reduce((acc, s) => acc + (s.otherCharges || 0), 0));
  const totalGrandSales = round2(sales.reduce((acc, s) => acc + (s.grandTotal || 0), 0));
  const totalGrossProfit = round2(sales.reduce((acc, s) => acc + (s.grossProfit || 0), 0));

  const totalExpenses = round2(expenses.reduce((acc, e) => acc + (e.amount || 0), 0));
  const netProfit = round2(totalGrossProfit - totalExpenses);

  return {
    salesCount: sales.length,
    expenseCount: expenses.length,
    salesRevenue: totalSalesRevenue,
    grandSales: totalGrandSales,
    productCost: totalProductCost,
    labourIncome: totalLabourIncome,
    discounts: totalDiscounts,
    otherCharges: totalOtherCharges,
    grossProfit: totalGrossProfit,
    totalExpenses,
    netProfit,
    isLoss: netProfit < 0,
  };
};

module.exports = {
  calculateItemProfit,
  calculateInvoiceTotals,
  calculateProfitBreakdown,
};
