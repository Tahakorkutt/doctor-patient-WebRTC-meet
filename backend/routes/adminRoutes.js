const express = require('express');

const adminHandler = require('../handlers/adminHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware('admin'));
router.get('/dashboard', adminHandler.getDashboard);

module.exports = router;
