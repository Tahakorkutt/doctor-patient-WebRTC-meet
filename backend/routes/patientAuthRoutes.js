const express = require('express');

const patientAuthHandler = require('../handlers/patientAuthHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', patientAuthHandler.register);
router.post('/login', patientAuthHandler.login);
router.get('/me', authMiddleware('patient'), patientAuthHandler.me);

module.exports = router;
