const express = require('express');
const router = express.Router();
const {
  getProfitLossReport,
  getCashSummaryReport,
  getOutstandingReport,
  getSalesReport,
  getPurchaseReport,
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.get('/profit-loss', protect, getProfitLossReport);
router.get('/cash-summary', protect, getCashSummaryReport);
router.get('/outstanding', protect, getOutstandingReport);
router.get('/sales', protect, getSalesReport);
router.get('/purchases', protect, getPurchaseReport);

module.exports = router;
