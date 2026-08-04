const express = require('express');

const doctorHandler = require('../handlers/doctorHandler');

const router = express.Router();

router.get('/', doctorHandler.listDoctors);
router.get('/specialties', doctorHandler.listSpecialties);

module.exports = router;
