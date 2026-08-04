const appointmentService = require('../services/appointmentService');
const { handleError } = require('../utils/errorHandler');

const createAppointment = async (req, res) => {
  try {
    const { scheduledAt, description } = req.body;
    const appointment = await appointmentService.createAppointment(
      req.user.userId,
      { scheduledAt, description },
    );

    return res.status(201).json({ success: true, data: { appointment } });
  } catch (error) {
    return handleError(res, error);
  }
};

const listPatientAppointments = async (req, res) => {
  try {
    const appointments = await appointmentService.getPatientAppointments(
      req.user.userId,
    );

    return res.status(200).json({ success: true, data: { appointments } });
  } catch (error) {
    return handleError(res, error);
  }
};

const listDoctorAppointments = async (req, res) => {
  try {
    const appointments = await appointmentService.getDoctorAppointments(
      req.user.userId,
    );

    return res.status(200).json({ success: true, data: { appointments } });
  } catch (error) {
    return handleError(res, error);
  }
};

const listDoctorNotifications = async (req, res) => {
  try {
    const unreadOnly = req.query.unread === 'true';
    const notifications = await appointmentService.getDoctorNotifications(
      req.user.userId,
      unreadOnly,
    );

    return res.status(200).json({ success: true, data: { notifications } });
  } catch (error) {
    return handleError(res, error);
  }
};

const markNotificationRead = (req, res) => {
  try {
    const notification = appointmentService.markNotificationRead(
      req.params.id,
      req.user.userId,
    );

    return res.status(200).json({ success: true, data: { notification } });
  } catch (error) {
    return handleError(res, error);
  }
};

const markAllNotificationsRead = (req, res) => {
  try {
    if (req.user.role === 'patient') {
      appointmentService.markAllPatientNotificationsRead(req.user.userId);
    } else {
      appointmentService.markAllNotificationsRead(req.user.userId);
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
};

const listPatientNotifications = async (req, res) => {
  try {
    const unreadOnly = req.query.unread === 'true';
    const notifications = await appointmentService.getPatientNotifications(
      req.user.userId,
      unreadOnly,
    );

    return res.status(200).json({ success: true, data: { notifications } });
  } catch (error) {
    return handleError(res, error);
  }
};

const markPatientNotificationRead = (req, res) => {
  try {
    const notification = appointmentService.markPatientNotificationRead(
      req.params.id,
      req.user.userId,
    );

    return res.status(200).json({ success: true, data: { notification } });
  } catch (error) {
    return handleError(res, error);
  }
};

const markAllPatientNotificationsRead = (req, res) => {
  try {
    appointmentService.markAllPatientNotificationsRead(req.user.userId);
    return res.status(200).json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  createAppointment,
  listPatientAppointments,
  listDoctorAppointments,
  listDoctorNotifications,
  listPatientNotifications,
  markNotificationRead,
  markPatientNotificationRead,
  markAllNotificationsRead,
  markAllPatientNotificationsRead,
};
