const express = require('express');
const router = express.Router();
const { getSales, getSaleById, createSale, voidSale } = require('../controllers/saleController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { ROLES } = require('../config/constants');

router.route('/')
  .get(protect, getSales)
  .post(protect, createSale);

router.route('/:id')
  .get(protect, getSaleById);

router.put('/:id/void', protect, authorize(ROLES.ADMIN), voidSale);

module.exports = router;
