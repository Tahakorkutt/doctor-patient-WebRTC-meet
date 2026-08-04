const express = require('express');

const adminAuthHandler = require('../handlers/adminAuthHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', adminAuthHandler.register);
router.post('/login', adminAuthHandler.login);
router.get('/me', authMiddleware('admin'), adminAuthHandler.me);

module.exports = router;
