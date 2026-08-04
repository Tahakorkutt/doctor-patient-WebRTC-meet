const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

const insertPatientStmt = db.prepare(`
  INSERT INTO patients (id, email, username, password_hash, image_url, created_at)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const findPatientByEmailStmt = db.prepare(
  'SELECT * FROM patients WHERE email = ?',
);

const findPatientByIdStmt = db.prepare(
  'SELECT * FROM patients WHERE id = ?',
);

class PatientModel {
  create({ email, username, passwordHash, imageUrl }) {
    const normalizedEmail = email.toLowerCase().trim();

    if (this.findByEmail(normalizedEmail)) {
      throw new Error('EMAIL_EXISTS');
    }

    const patient = {
      id: uuidv4(),
      email: normalizedEmail,
      username: username.trim(),
      passwordHash,
      imageUrl: imageUrl || '/icons/logo.svg',
      createdAt: new Date().toISOString(),
    };

    insertPatientStmt.run(
      patient.id,
      patient.email,
      patient.username,
      patient.passwordHash,
      patient.imageUrl,
      patient.createdAt,
    );

    return this.toPublic(patient);
  }

  findByEmail(email) {
    const row = findPatientByEmailStmt.get(email.toLowerCase().trim());
    return row ? this.mapRow(row) : null;
  }

  findById(id) {
    const row = findPatientByIdStmt.get(id);
    return row ? this.mapRow(row) : null;
  }

  getAll() {
    const rows = db
      .prepare('SELECT * FROM patients ORDER BY username ASC')
      .all();

    return rows.map((row) => this.toPublic(this.mapRow(row)));
  }

  mapRow(row) {
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      passwordHash: row.password_hash,
      imageUrl: row.image_url,
      createdAt: row.created_at,
    };
  }

  toPublic(patient) {
    return {
      id: patient.id,
      role: 'patient',
      email: patient.email,
      username: patient.username,
      imageUrl: patient.imageUrl,
      createdAt: patient.createdAt,
    };
  }
}

module.exports = new PatientModel();
