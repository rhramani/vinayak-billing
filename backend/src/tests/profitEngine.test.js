const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateItemProfit, calculateInvoiceTotals, calculateProfitBreakdown } = require('../services/profitEngine');

test('Profit Engine - Item Profit calculation with cost snapshot', () => {
  const item = {
    quantity: 2,
    purchasePrice: 6000,
    sellingPrice: 10000,
    labour: 500,
    discount: 200,
    otherCost: 100,
    gstPercent: 18,
  };

  const result = calculateItemProfit(item);

  // Item Cost: 2 * 6000 = 12,000
  assert.equal(result.itemCost, 12000);
  // Base Selling: 2 * 10000 = 20,000
  assert.equal(result.baseSelling, 20000);
  // Taxable: 20000 + 500 - 200 = 20,300
  // GST (18% of 20300): 3654
  assert.equal(result.gstAmount, 3654);
  // Line Total: 20300 + 3654 = 23,954
  assert.equal(result.lineTotal, 23954);
  // Profit: (20000 - 12000) + 500 - 200 - 100 = 8000 + 500 - 300 = 8,200
  assert.equal(result.profit, 8200);
});

test('Profit Engine - Test Scenario 47 from Master Prompt', () => {
  // Scenario 47:
  // Product: Purchase Cost = 6000, Selling Price = 10000, Labour = 500, Discount = 200, Other Direct Cost = 100
  // Customer pays 5,000 (partial).
  // Then add 1,000 shop expense -> Net Profit reduces by 1,000.
  const item = {
    product: 'dummyId',
    sku: 'TEST-SKU',
    name: 'Android Screen',
    quantity: 1,
    purchasePrice: 6000,
    sellingPrice: 10000,
    labour: 500,
    discount: 200,
    otherCost: 100,
    gstPercent: 0,
  };

  const invoice = calculateInvoiceTotals([item]);

  assert.equal(invoice.subtotal, 10000);
  assert.equal(invoice.totalCost, 6000);
  assert.equal(invoice.labourTotal, 500);
  assert.equal(invoice.discountTotal, 200);
  // Grand Total = 10000 - 200 + 500 = 10,300
  assert.equal(invoice.grandTotal, 10300);
  // Gross Profit = (10000 - 6000) + 500 - 200 - 100 = 4,200
  assert.equal(invoice.grossProfit, 4200);

  // Period test with ₹1,000 expense
  const sales = [invoice];
  const expenses = [{ amount: 1000 }];

  const periodResult = calculateProfitBreakdown(sales, expenses);
  assert.equal(periodResult.grossProfit, 4200);
  assert.equal(periodResult.totalExpenses, 1000);
  // Net Profit = 4200 - 1000 = 3,200
  assert.equal(periodResult.netProfit, 3200);
});

test('Profit Engine - Credit Sale does not affect sales revenue on subsequent payment', () => {
  // Selling 10,000 on credit:
  // Sales = 10,000
  const item = {
    quantity: 1,
    purchasePrice: 7000,
    sellingPrice: 10000,
    labour: 0,
    discount: 0,
    gstPercent: 0,
  };
  const invoice = calculateInvoiceTotals([item]);
  assert.equal(invoice.subtotal, 10000);
  assert.equal(invoice.grossProfit, 3000);

  // When customer later pays, that is a Payment transaction, not a Sale transaction.
  // Period profit calculation is solely derived from sales invoices & expenses:
  const sales = [invoice];
  const expenses = [];
  const period = calculateProfitBreakdown(sales, expenses);
  assert.equal(period.salesRevenue, 10000);
  assert.equal(period.grossProfit, 3000);
});
