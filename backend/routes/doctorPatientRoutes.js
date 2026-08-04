const express = require('express');

const patientHandler = require('../handlers/patientHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware('doctor'), patientHandler.listPatients);

module.exports = router;
