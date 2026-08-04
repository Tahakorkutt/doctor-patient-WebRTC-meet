const express = require('express');

const doctorAuthHandler = require('../handlers/doctorAuthHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', doctorAuthHandler.register);
router.post('/login', doctorAuthHandler.login);
router.get('/me', authMiddleware('doctor'), doctorAuthHandler.me);

module.exports = router;
