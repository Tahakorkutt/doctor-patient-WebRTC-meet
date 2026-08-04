const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class NotificationModel {
  create({ doctorId, patientId, appointmentId, message }) {
    const notification = {
      id: uuidv4(),
      doctorId,
      patientId,
      appointmentId,
      message,
      isRead: 0,
      createdAt: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO notifications (
        id, doctor_id, patient_id, appointment_id, message, is_read, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      notification.id,
      notification.doctorId,
      notification.patientId,
      notification.appointmentId,
      notification.message,
      notification.isRead,
      notification.createdAt,
    );

    return notification;
  }

  findByDoctor(doctorId, unreadOnly = false) {
    const query = unreadOnly
      ? `
        SELECT * FROM notifications
        WHERE doctor_id = ? AND is_read = 0
        ORDER BY created_at DESC
      `
      : `
        SELECT * FROM notifications
        WHERE doctor_id = ?
        ORDER BY created_at DESC
      `;

    const rows = db.prepare(query).all(doctorId);
    return rows.map((row) => this.mapRow(row));
  }

  markAsRead(id, doctorId) {
    db.prepare(`
      UPDATE notifications
      SET is_read = 1
      WHERE id = ? AND doctor_id = ?
    `).run(id, doctorId);

    const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(id);
    return row ? this.mapRow(row) : null;
  }

  markAllAsRead(doctorId) {
    db.prepare(`
      UPDATE notifications
      SET is_read = 1
      WHERE doctor_id = ? AND is_read = 0
    `).run(doctorId);
  }

  mapRow(row) {
    return {
      id: row.id,
      doctorId: row.doctor_id,
      patientId: row.patient_id,
      appointmentId: row.appointment_id,
      message: row.message,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at,
    };
  }
}

module.exports = new NotificationModel();
