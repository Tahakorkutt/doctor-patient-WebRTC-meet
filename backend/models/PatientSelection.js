const db = require('../database/db');

class PatientSelectionModel {
  upsert({ patientId, doctorId }) {
    const updatedAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO patient_selections (patient_id, doctor_id, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(patient_id) DO UPDATE SET
        doctor_id = excluded.doctor_id,
        updated_at = excluded.updated_at
    `).run(patientId, doctorId, updatedAt);

    return { patientId, doctorId, updatedAt };
  }

  findByPatient(patientId) {
    const row = db
      .prepare('SELECT * FROM patient_selections WHERE patient_id = ?')
      .get(patientId);

    if (!row) return null;

    return {
      patientId: row.patient_id,
      doctorId: row.doctor_id,
      updatedAt: row.updated_at,
    };
  }
}

module.exports = new PatientSelectionModel();
