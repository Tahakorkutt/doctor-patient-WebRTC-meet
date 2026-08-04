const express = require('express');

const meetingHandler = require('../handlers/meetingHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware('patient'), meetingHandler.getPatientMeetings);
router.get('/active', authMiddleware('patient'), meetingHandler.getPatientActiveMeeting);
router.post('/selection', authMiddleware('patient'), meetingHandler.saveSelection);

module.exports = router;
