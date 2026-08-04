const express = require('express');

const meetingHandler = require('../handlers/meetingHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware('doctor'), meetingHandler.createMeeting);
router.get('/active', authMiddleware('doctor'), meetingHandler.getActiveMeeting);

module.exports = router;
