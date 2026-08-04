const express = require('express');

const appointmentHandler = require('../handlers/appointmentHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware('doctor'), appointmentHandler.listDoctorAppointments);
router.get('/notifications', authMiddleware('doctor'), appointmentHandler.listDoctorNotifications);
router.post(
  '/notifications/read-all',
  authMiddleware('doctor'),
  appointmentHandler.markAllNotificationsRead,
);
router.post(
  '/notifications/:id/read',
  authMiddleware('doctor'),
  appointmentHandler.markNotificationRead,
);

module.exports = router;
