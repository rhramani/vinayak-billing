const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Payment = require('../models/Payment');
const { recordLedgerEntry } = require('./ledgerService');
const { PAYMENT_STATUS, PARTY_TYPES, LEDGER_ENTRY_TYPES } = require('../config/constants');
const { round2 } = require('../utils/currencyUtils');

/**
 * Process payment and apply allocations to unpaid documents (Invoices or Purchases).
 */
const processPaymentAndAllocations = async ({
  paymentNumber,
  paymentDate = new Date(),
  partyType,
  partyId,
  partyName,
  amount,
  paymentMethod,
  referenceNumber = '',
  allocations = [],
  notes = '',
  userId = null,
}) => {
  const totalAmount = round2(amount);
  let totalAllocated = 0;
  const processedAllocations = [];

  // Apply to specific invoices / purchases
  for (const alloc of allocations) {
    const allocAmount = round2(alloc.allocatedAmount);
    if (allocAmount <= 0) continue;

    if (alloc.documentType === 'Sale') {
      const sale = await Sale.findById(alloc.documentId);
      if (!sale) throw new Error(`Invoice not found: ${alloc.documentId}`);

      const newPaid = round2(sale.paidAmount + allocAmount);
      const newBalance = round2(sale.grandTotal - newPaid);

      sale.paidAmount = newPaid;
      sale.balanceAmount = Math.max(0, newBalance);
      sale.paymentStatus = newBalance <= 0 ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PARTIAL;
      await sale.save();

      processedAllocations.push({
        documentType: 'Sale',
        documentId: sale._id,
        documentNumber: sale.invoiceNumber,
        allocatedAmount: allocAmount,
      });
      totalAllocated += allocAmount;
    } else if (alloc.documentType === 'Purchase') {
      const purchase = await Purchase.findById(alloc.documentId);
      if (!purchase) throw new Error(`Purchase bill not found: ${alloc.documentId}`);

      const newPaid = round2(purchase.paidAmount + allocAmount);
      const newPending = round2(purchase.grandTotal - newPaid);

      purchase.paidAmount = newPaid;
      purchase.pendingAmount = Math.max(0, newPending);
      purchase.paymentStatus = newPending <= 0 ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PARTIAL;
      await purchase.save();

      processedAllocations.push({
        documentType: 'Purchase',
        documentId: purchase._id,
        documentNumber: purchase.purchaseNumber,
        allocatedAmount: allocAmount,
      });
      totalAllocated += allocAmount;
    }
  }

  totalAllocated = round2(totalAllocated);
  const unallocatedAmount = round2(Math.max(0, totalAmount - totalAllocated));
  const isAdvance = unallocatedAmount > 0;

  // Create payment record
  const payment = await Payment.create({
    paymentNumber,
    paymentDate,
    partyType,
    partyId,
    partyName,
    amount: totalAmount,
    paymentMethod,
    referenceNumber,
    isAdvance,
    unallocatedAmount,
    allocations: processedAllocations,
    notes,
    createdBy: userId,
  });

  // Record ledger entry
  if (partyType === PARTY_TYPES.SUPPLIER) {
    // Payment to supplier is debit (reduces payable)
    await recordLedgerEntry({
      partyType,
      partyId,
      transactionDate: paymentDate,
      entryType: LEDGER_ENTRY_TYPES.PAYMENT,
      referenceNumber: paymentNumber,
      referenceId: payment._id,
      referenceModel: 'Payment',
      debit: totalAmount,
      credit: 0,
      notes: `Payment made via ${paymentMethod} (Ref: ${referenceNumber || 'N/A'})`,
    });
  } else {
    // Payment from customer/garage is credit (reduces receivable)
    await recordLedgerEntry({
      partyType,
      partyId,
      transactionDate: paymentDate,
      entryType: LEDGER_ENTRY_TYPES.PAYMENT,
      referenceNumber: paymentNumber,
      referenceId: payment._id,
      referenceModel: 'Payment',
      debit: 0,
      credit: totalAmount,
      notes: `Payment received via ${paymentMethod} (Ref: ${referenceNumber || 'N/A'})`,
    });
  }

  return payment;
};

module.exports = {
  processPaymentAndAllocations,
};
