const express = require('express');
const router = express.Router();
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { ROLES } = require('../config/constants');

router.route('/')
  .get(protect, getSettings)
  .put(protect, authorize(ROLES.ADMIN), updateSettings);

module.exports = router;
