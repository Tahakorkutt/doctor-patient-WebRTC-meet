const express = require('express');

const adminAuthRoutes = require('./adminAuthRoutes');
const adminRoutes = require('./adminRoutes');
const doctorAppointmentRoutes = require('./doctorAppointmentRoutes');
const doctorAuthRoutes = require('./doctorAuthRoutes');
const doctorMeetingRoutes = require('./doctorMeetingRoutes');
const doctorPatientRoutes = require('./doctorPatientRoutes');
const doctorRoutes = require('./doctorRoutes');
const meetingRoutes = require('./meetingRoutes');
const patientAppointmentRoutes = require('./patientAppointmentRoutes');
const patientAuthRoutes = require('./patientAuthRoutes');
const patientMeetingRoutes = require('./patientMeetingRoutes');
const patientPaymentRoutes = require('./patientPaymentRoutes');

const router = express.Router();

router.use('/admin/auth', adminAuthRoutes);
router.use('/admin', adminRoutes);
router.use('/patient/auth', patientAuthRoutes);
router.use('/patient/meetings', patientMeetingRoutes);
router.use('/patient/appointments', patientAppointmentRoutes);
router.use('/patient/payments', patientPaymentRoutes);
router.use('/doctor/auth', doctorAuthRoutes);
router.use('/doctor/patients', doctorPatientRoutes);
router.use('/doctor/meetings', doctorMeetingRoutes);
router.use('/doctor/appointments', doctorAppointmentRoutes);
router.use('/doctors', doctorRoutes);
router.use('/meetings', meetingRoutes);
router.use('/auth', patientAuthRoutes);

router.get('/health', (_req, res) => {
  res.json({ success: true, message: 'YOOM API is running.' });
});

module.exports = router;
