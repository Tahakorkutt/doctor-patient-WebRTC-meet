const express = require('express');

const appointmentHandler = require('../handlers/appointmentHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware('patient'), appointmentHandler.createAppointment);
router.get('/', authMiddleware('patient'), appointmentHandler.listPatientAppointments);
router.get(
  '/notifications',
  authMiddleware('patient'),
  appointmentHandler.listPatientNotifications,
);
router.post(
  '/notifications/read-all',
  authMiddleware('patient'),
  appointmentHandler.markAllPatientNotificationsRead,
);
router.post(
  '/notifications/:id/read',
  authMiddleware('patient'),
  appointmentHandler.markPatientNotificationRead,
);

module.exports = router;
