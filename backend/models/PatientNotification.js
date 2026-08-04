const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class PatientNotificationModel {
  create({ patientId, doctorId, appointmentId, message }) {
    const notification = {
      id: uuidv4(),
      patientId,
      doctorId,
      appointmentId,
      message,
      isRead: 0,
      createdAt: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO patient_notifications (
        id, patient_id, doctor_id, appointment_id, message, is_read, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      notification.id,
      notification.patientId,
      notification.doctorId,
      notification.appointmentId,
      notification.message,
      notification.isRead,
      notification.createdAt,
    );

    return notification;
  }

  findByAppointment(appointmentId) {
    const row = db
      .prepare('SELECT * FROM patient_notifications WHERE appointment_id = ?')
      .get(appointmentId);

    return row ? this.mapRow(row) : null;
  }

  findByPatient(patientId, unreadOnly = false) {
    const query = unreadOnly
      ? `
        SELECT * FROM patient_notifications
        WHERE patient_id = ? AND is_read = 0
        ORDER BY created_at DESC
      `
      : `
        SELECT * FROM patient_notifications
        WHERE patient_id = ?
        ORDER BY created_at DESC
      `;

    const rows = db.prepare(query).all(patientId);
    return rows.map((row) => this.mapRow(row));
  }

  markAsRead(id, patientId) {
    db.prepare(`
      UPDATE patient_notifications
      SET is_read = 1
      WHERE id = ? AND patient_id = ?
    `).run(id, patientId);

    const row = db
      .prepare('SELECT * FROM patient_notifications WHERE id = ?')
      .get(id);

    return row ? this.mapRow(row) : null;
  }

  markAllAsRead(patientId) {
    db.prepare(`
      UPDATE patient_notifications
      SET is_read = 1
      WHERE patient_id = ? AND is_read = 0
    `).run(patientId);
  }

  mapRow(row) {
    return {
      id: row.id,
      patientId: row.patient_id,
      doctorId: row.doctor_id,
      appointmentId: row.appointment_id,
      message: row.message,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at,
    };
  }
}

module.exports = new PatientNotificationModel();
