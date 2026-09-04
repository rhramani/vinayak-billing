const express = require('express');
const router = express.Router();
const {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierLedgerEntries,
} = require('../controllers/supplierController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getSuppliers)
  .post(protect, createSupplier);

router.route('/:id')
  .get(protect, getSupplierById)
  .put(protect, updateSupplier)
  .delete(protect, deleteSupplier);

router.get('/:id/ledger', protect, getSupplierLedgerEntries);

module.exports = router;
