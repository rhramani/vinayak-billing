const express = require('express');
const router = express.Router();
const {
  getGarages,
  getGarageById,
  createGarage,
  updateGarage,
  deleteGarage,
  getGarageLedgerEntries,
} = require('../controllers/garageController');
const { protect } = require('../middleware/auth');

router.route('/')
  .get(protect, getGarages)
  .post(protect, createGarage);

router.route('/:id')
  .get(protect, getGarageById)
  .put(protect, updateGarage)
  .delete(protect, deleteGarage);

router.get('/:id/ledger', protect, getGarageLedgerEntries);

module.exports = router;
