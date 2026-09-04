const express = require('express');
const router = express.Router();
const { getDashboardKPIs, getProfitDrilldown } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.get('/kpis', protect, getDashboardKPIs);
router.get('/profit-drilldown', protect, getProfitDrilldown);

module.exports = router;
