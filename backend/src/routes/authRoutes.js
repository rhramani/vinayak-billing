const express = require('express');
const router = express.Router();
const { loginUser, registerUser, getMe, getUsers } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { ROLES } = require('../config/constants');

router.post('/login', loginUser);
router.post('/register', protect, authorize(ROLES.ADMIN), registerUser);
router.get('/me', protect, getMe);
router.get('/users', protect, authorize(ROLES.ADMIN), getUsers);

module.exports = router;
