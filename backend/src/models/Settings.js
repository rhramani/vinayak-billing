const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    shopName: {
      type: String,
      default: 'New Siddhi Vinayak Car Accessories',
    },
    tagline: {
      type: String,
      default: 'Premium Car Accessories & Electrical Fitting Specialist',
    },
    address: {
      type: String,
      default: 'Shop No. 4-5, Near Overbridge, Ring Road, Surat, Gujarat - 395002',
    },
    phone: {
      type: String,
      default: '+91 98765 43210',
    },
    whatsapp: {
      type: String,
      default: '+91 98765 43210',
    },
    email: {
      type: String,
      default: 'info@newsiddhivinayak.com',
    },
    gstin: {
      type: String,
      default: '24AAAAA0000A1Z5',
    },
    invoicePrefix: {
      type: String,
      default: 'INV-',
    },
    purchasePrefix: {
      type: String,
      default: 'PUR-',
    },
    paymentPrefix: {
      type: String,
      default: 'PAY-',
    },
    returnPrefix: {
      type: String,
      default: 'RET-',
    },
    expensePrefix: {
      type: String,
      default: 'EXP-',
    },
    currency: {
      type: String,
      default: 'INR',
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    invoiceTerms: {
      type: String,
      default: '1. Goods once sold will not be taken back without original bill.\n2. Warranty is as per manufacturer terms.\n3. Subject to Surat jurisdiction.',
    },
    bankDetails: {
      accountName: { type: String, default: 'New Siddhi Vinayak Car Accessories' },
      bankName: { type: String, default: 'State Bank of India' },
      accountNumber: { type: String, default: '38920194829' },
      ifsc: { type: String, default: 'SBIN0001234' },
      upiId: { type: String, default: 'newsiddhivinayak@upi' },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Settings', settingsSchema);
