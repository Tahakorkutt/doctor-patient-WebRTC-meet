const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class AppointmentModel {
  create({ doctorId, patientId, scheduledAt, description }) {
    const appointment = {
      id: uuidv4(),
      doctorId,
      patientId,
      scheduledAt,
      description: description || '',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO appointments (
        id, doctor_id, patient_id, scheduled_at, description, status, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      appointment.id,
      appointment.doctorId,
      appointment.patientId,
      appointment.scheduledAt,
      appointment.description,
      appointment.status,
      appointment.createdAt,
    );

    return appointment;
  }

  findById(id) {
    const row = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
    return row ? this.mapRow(row) : null;
  }

  findByPatient(patientId) {
    const rows = db
      .prepare(`
        SELECT * FROM appointments
        WHERE patient_id = ?
        ORDER BY scheduled_at ASC
      `)
      .all(patientId);

    return rows.map((row) => this.mapRow(row));
  }

  findByDoctor(doctorId) {
    const rows = db
      .prepare(`
        SELECT * FROM appointments
        WHERE doctor_id = ?
        ORDER BY scheduled_at ASC
      `)
      .all(doctorId);

    return rows.map((row) => this.mapRow(row));
  }

  mapRow(row) {
    return {
      id: row.id,
      doctorId: row.doctor_id,
      patientId: row.patient_id,
      scheduledAt: row.scheduled_at,
      description: row.description,
      status: row.status,
      createdAt: row.created_at,
    };
  }
}

module.exports = new AppointmentModel();
