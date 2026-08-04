const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

const insertDoctorStmt = db.prepare(`
  INSERT INTO doctors (
    id, email, full_name, specialty, password_hash, image_url, created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const findDoctorByEmailStmt = db.prepare(
  'SELECT * FROM doctors WHERE email = ?',
);

const findDoctorByIdStmt = db.prepare(
  'SELECT * FROM doctors WHERE id = ?',
);

class DoctorModel {
  create({ email, fullName, specialty, passwordHash, imageUrl }) {
    const normalizedEmail = email.toLowerCase().trim();

    if (this.findByEmail(normalizedEmail)) {
      throw new Error('EMAIL_EXISTS');
    }

    const doctor = {
      id: uuidv4(),
      email: normalizedEmail,
      fullName: fullName.trim(),
      specialty: specialty.trim(),
      passwordHash,
      imageUrl: imageUrl || '/icons/logo.svg',
      createdAt: new Date().toISOString(),
    };

    insertDoctorStmt.run(
      doctor.id,
      doctor.email,
      doctor.fullName,
      doctor.specialty,
      doctor.passwordHash,
      doctor.imageUrl,
      doctor.createdAt,
    );

    return this.toPublic(doctor);
  }

  findByEmail(email) {
    const row = findDoctorByEmailStmt.get(email.toLowerCase().trim());
    return row ? this.mapRow(row) : null;
  }

  findById(id) {
    const row = findDoctorByIdStmt.get(id);
    return row ? this.mapRow(row) : null;
  }

  getAll(specialty) {
    let rows;

    if (specialty) {
      rows = db
        .prepare('SELECT * FROM doctors WHERE specialty = ? ORDER BY full_name')
        .all(specialty.trim());
    } else {
      rows = db
        .prepare('SELECT * FROM doctors ORDER BY specialty, full_name')
        .all();
    }

    return rows.map((row) => this.toPublic(this.mapRow(row)));
  }

  getSpecialties() {
    const rows = db
      .prepare(
        'SELECT DISTINCT specialty FROM doctors ORDER BY specialty ASC',
      )
      .all();

    return rows.map((row) => row.specialty);
  }

  mapRow(row) {
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      specialty: row.specialty,
      passwordHash: row.password_hash,
      imageUrl: row.image_url,
      createdAt: row.created_at,
    };
  }

  toPublic(doctor) {
    return {
      id: doctor.id,
      role: 'doctor',
      email: doctor.email,
      fullName: doctor.fullName,
      specialty: doctor.specialty,
      imageUrl: doctor.imageUrl,
      createdAt: doctor.createdAt,
    };
  }
}

module.exports = new DoctorModel();
