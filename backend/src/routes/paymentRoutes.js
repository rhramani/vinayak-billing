const express = require('express');
const router = express.Router();
const { getPayments, createPayment, getUnpaidDocuments } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getPayments)
  .post(protect, createPayment);

router.get('/unpaid-documents', protect, getUnpaidDocuments);

module.exports = router;
