const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class MeetingModel {
  create({ doctorId, patientId }) {
    const meeting = {
      id: uuidv4(),
      doctorId,
      patientId,
      status: 'active',
      createdAt: new Date().toISOString(),
      endedAt: null,
    };

    db.prepare(`
      INSERT INTO meetings (id, doctor_id, patient_id, status, created_at, ended_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      meeting.id,
      meeting.doctorId,
      meeting.patientId,
      meeting.status,
      meeting.createdAt,
      meeting.endedAt,
    );

    return meeting;
  }

  findById(id) {
    const row = db.prepare('SELECT * FROM meetings WHERE id = ?').get(id);
    return row ? this.mapRow(row) : null;
  }

  findActiveForDoctor(doctorId) {
    const rows = db
      .prepare(`
        SELECT * FROM meetings
        WHERE doctor_id = ? AND status = 'active'
        ORDER BY created_at DESC
      `)
      .all(doctorId);

    return rows.map((row) => this.mapRow(row));
  }

  findActiveForPatient(patientId) {
    const rows = db
      .prepare(`
        SELECT * FROM meetings
        WHERE patient_id = ? AND status = 'active'
        ORDER BY created_at DESC
      `)
      .all(patientId);

    return rows.map((row) => this.mapRow(row));
  }

  findByPatient(patientId) {
    const rows = db
      .prepare(`
        SELECT * FROM meetings
        WHERE patient_id = ?
        ORDER BY created_at DESC
      `)
      .all(patientId);

    return rows.map((row) => this.mapRow(row));
  }

  getAll() {
    const rows = db
      .prepare(`
        SELECT * FROM meetings
        ORDER BY created_at DESC
      `)
      .all();

    return rows.map((row) => this.mapRow(row));
  }

  endMeeting(id) {
    const endedAt = new Date().toISOString();

    db.prepare(`
      UPDATE meetings
      SET status = 'ended', ended_at = ?
      WHERE id = ?
    `).run(endedAt, id);

    return this.findById(id);
  }

  mapRow(row) {
    return {
      id: row.id,
      doctorId: row.doctor_id,
      patientId: row.patient_id,
      status: row.status,
      createdAt: row.created_at,
      endedAt: row.ended_at,
    };
  }
}

module.exports = new MeetingModel();
