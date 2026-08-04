const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class AdminModel {
  create({ email, fullName, passwordHash, imageUrl }) {
    const normalizedEmail = email.toLowerCase().trim();

    if (this.findByEmail(normalizedEmail)) {
      throw new Error('EMAIL_EXISTS');
    }

    const admin = {
      id: uuidv4(),
      email: normalizedEmail,
      fullName: fullName.trim(),
      passwordHash,
      imageUrl: imageUrl || '/icons/logo.svg',
      createdAt: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO admins (
        id, email, full_name, password_hash, image_url, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      admin.id,
      admin.email,
      admin.fullName,
      admin.passwordHash,
      admin.imageUrl,
      admin.createdAt,
    );

    return this.toPublic(admin);
  }

  findByEmail(email) {
    const row = db
      .prepare('SELECT * FROM admins WHERE email = ?')
      .get(email.toLowerCase().trim());
    return row ? this.mapRow(row) : null;
  }

  findById(id) {
    const row = db.prepare('SELECT * FROM admins WHERE id = ?').get(id);
    return row ? this.mapRow(row) : null;
  }

  mapRow(row) {
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      passwordHash: row.password_hash,
      imageUrl: row.image_url,
      createdAt: row.created_at,
    };
  }

  toPublic(admin) {
    return {
      id: admin.id,
      role: 'admin',
      email: admin.email,
      fullName: admin.fullName,
      imageUrl: admin.imageUrl,
      createdAt: admin.createdAt,
    };
  }
}

module.exports = new AdminModel();
