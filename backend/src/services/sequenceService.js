const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Settings = require('../models/Settings');

const getNextSequence = async (type) => {
  const settings = (await Settings.findOne()) || {};
  let prefix = '';
  let count = 0;

  switch (type) {
    case 'sale':
      prefix = settings.invoicePrefix || 'INV-';
      count = await Sale.countDocuments();
      break;
    case 'purchase':
      prefix = settings.purchasePrefix || 'PUR-';
      count = await Purchase.countDocuments();
      break;
    case 'payment':
      prefix = settings.paymentPrefix || 'PAY-';
      count = await Payment.countDocuments();
      break;
    case 'expense':
      prefix = settings.expensePrefix || 'EXP-';
      count = await Expense.countDocuments();
      break;
    default:
      prefix = 'DOC-';
      count = 0;
  }

  const nextNum = count + 1;
  return `${prefix}${String(nextNum).padStart(6, '0')}`;
};

module.exports = {
  getNextSequence,
};
