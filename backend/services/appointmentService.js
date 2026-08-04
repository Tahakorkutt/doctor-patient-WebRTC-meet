const AppointmentModel = require('../models/Appointment');
const DoctorModel = require('../models/Doctor');
const NotificationModel = require('../models/Notification');
const PatientModel = require('../models/Patient');
const PatientNotificationModel = require('../models/PatientNotification');
const PatientSelectionModel = require('../models/PatientSelection');

class AppointmentService {
  async enrichAppointment(appointment) {
    const doctor = DoctorModel.findById(appointment.doctorId);
    const patient = PatientModel.findById(appointment.patientId);

    return {
      ...appointment,
      doctor: doctor ? DoctorModel.toPublic(doctor) : null,
      patient: patient ? PatientModel.toPublic(patient) : null,
    };
  }

  async createAppointment(patientId, { scheduledAt, description }) {
    if (!scheduledAt) {
      throw new Error('MISSING_FIELDS');
    }

    const scheduledDate = new Date(scheduledAt);

    if (Number.isNaN(scheduledDate.getTime())) {
      throw new Error('INVALID_DATE');
    }

    if (scheduledDate.getTime() < Date.now()) {
      throw new Error('PAST_DATE');
    }

    const selection = PatientSelectionModel.findByPatient(patientId);

    if (!selection) {
      throw new Error('DOCTOR_NOT_SELECTED');
    }

    const patient = PatientModel.findById(patientId);
    const doctor = DoctorModel.findById(selection.doctorId);

    if (!patient || !doctor) {
      throw new Error('USER_NOT_FOUND');
    }

    const appointment = AppointmentModel.create({
      doctorId: selection.doctorId,
      patientId,
      scheduledAt: scheduledDate.toISOString(),
      description,
    });

    const formattedDate = scheduledDate.toLocaleString('tr-TR', {
      dateStyle: 'full',
      timeStyle: 'short',
    });

    NotificationModel.create({
      doctorId: selection.doctorId,
      patientId,
      appointmentId: appointment.id,
      message: `${patient.username} yeni randevu oluşturdu: ${formattedDate}`,
    });

    PatientNotificationModel.create({
      patientId,
      doctorId: selection.doctorId,
      appointmentId: appointment.id,
      message: `Randevunuz oluşturuldu: ${formattedDate} · ${doctor.fullName}`,
    });

    return this.enrichAppointment(appointment);
  }

  async getPatientAppointments(patientId) {
    const appointments = AppointmentModel.findByPatient(patientId);
    return Promise.all(
      appointments.map((appointment) => this.enrichAppointment(appointment)),
    );
  }

  async getDoctorAppointments(doctorId) {
    const appointments = AppointmentModel.findByDoctor(doctorId);
    return Promise.all(
      appointments.map((appointment) => this.enrichAppointment(appointment)),
    );
  }

  async getDoctorNotifications(doctorId, unreadOnly = false) {
    const notifications = NotificationModel.findByDoctor(doctorId, unreadOnly);

    return Promise.all(
      notifications.map(async (notification) => {
        const patient = PatientModel.findById(notification.patientId);
        const appointment = AppointmentModel.findById(notification.appointmentId);

        return {
          ...notification,
          patient: patient ? PatientModel.toPublic(patient) : null,
          appointment: appointment
            ? await this.enrichAppointment(appointment)
            : null,
        };
      }),
    );
  }

  markNotificationRead(notificationId, doctorId) {
    const notification = NotificationModel.markAsRead(notificationId, doctorId);

    if (!notification) {
      throw new Error('NOTIFICATION_NOT_FOUND');
    }

    return notification;
  }

  markAllNotificationsRead(doctorId) {
    NotificationModel.markAllAsRead(doctorId);
  }

  async backfillPatientNotifications(patientId) {
    const appointments = AppointmentModel.findByPatient(patientId);

    for (const appointment of appointments) {
      if (PatientNotificationModel.findByAppointment(appointment.id)) {
        continue;
      }

      const doctor = DoctorModel.findById(appointment.doctorId);
      const formattedDate = new Date(appointment.scheduledAt).toLocaleString(
        'tr-TR',
        { dateStyle: 'full', timeStyle: 'short' },
      );

      PatientNotificationModel.create({
        patientId,
        doctorId: appointment.doctorId,
        appointmentId: appointment.id,
        message: `Randevunuz oluşturuldu: ${formattedDate} · ${doctor?.fullName || 'Doktor'}`,
      });
    }
  }

  async getPatientNotifications(patientId, unreadOnly = false) {
    await this.backfillPatientNotifications(patientId);

    const notifications = PatientNotificationModel.findByPatient(
      patientId,
      unreadOnly,
    );

    return Promise.all(
      notifications.map(async (notification) => {
        const doctor = DoctorModel.findById(notification.doctorId);
        const appointment = AppointmentModel.findById(notification.appointmentId);

        return {
          ...notification,
          doctor: doctor ? DoctorModel.toPublic(doctor) : null,
          appointment: appointment
            ? await this.enrichAppointment(appointment)
            : null,
        };
      }),
    );
  }

  markPatientNotificationRead(notificationId, patientId) {
    const notification = PatientNotificationModel.markAsRead(
      notificationId,
      patientId,
    );

    if (!notification) {
      throw new Error('NOTIFICATION_NOT_FOUND');
    }

    return notification;
  }

  markAllPatientNotificationsRead(patientId) {
    PatientNotificationModel.markAllAsRead(patientId);
  }
}

module.exports = new AppointmentService();
