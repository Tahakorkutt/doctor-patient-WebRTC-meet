const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, '..', 'data');
const dbPath =
  process.env.DATABASE_PATH || path.join(dataDir, 'boom.db');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT '/icons/logo.svg',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT '/icons/logo.svg',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admins (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT '/icons/logo.svg',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patient_selections (
    patient_id TEXT PRIMARY KEY,
    doctor_id TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (doctor_id) REFERENCES doctors(id)
  );

  CREATE TABLE IF NOT EXISTS meetings (
    id TEXT PRIMARY KEY,
    doctor_id TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    ended_at TEXT,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    FOREIGN KEY (patient_id) REFERENCES patients(id)
  );

  CREATE TABLE IF NOT EXISTS meeting_messages (
    id TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    content TEXT NOT NULL,
    file_name TEXT,
    file_url TEXT,
    file_mime TEXT,
    file_size INTEGER,
    created_at TEXT NOT NULL,
    FOREIGN KEY (meeting_id) REFERENCES meetings(id)
  );

  CREATE TABLE IF NOT EXISTS meeting_signals (
    id TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    signal_type TEXT NOT NULL,
    payload TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (meeting_id) REFERENCES meetings(id)
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    doctor_id TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    scheduled_at TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    FOREIGN KEY (patient_id) REFERENCES patients(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    doctor_id TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    appointment_id TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (appointment_id) REFERENCES appointments(id)
  );

  CREATE TABLE IF NOT EXISTS patient_notifications (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    doctor_id TEXT NOT NULL,
    appointment_id TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    FOREIGN KEY (appointment_id) REFERENCES appointments(id)
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    meeting_id TEXT NOT NULL,
    amount TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'TRY',
    status TEXT NOT NULL DEFAULT 'pending',
    conversation_id TEXT NOT NULL,
    iyzico_token TEXT,
    paid_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (meeting_id) REFERENCES meetings(id),
    UNIQUE(patient_id, meeting_id)
  );

  CREATE TABLE IF NOT EXISTS payment_threeds_sessions (
    id TEXT PRIMARY KEY,
    payment_id TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    meeting_id TEXT NOT NULL,
    indic_payment_id TEXT NOT NULL,
    conversation_id TEXT NOT NULL,
    confirm_url TEXT NOT NULL,
    form_fields TEXT NOT NULL,
    sandbox_hint TEXT,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (payment_id) REFERENCES payments(id),
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (meeting_id) REFERENCES meetings(id)
  );
`);

const meetingMessageColumns = db
  .prepare('PRAGMA table_info(meeting_messages)')
  .all()
  .map((column) => column.name);

if (!meetingMessageColumns.includes('file_name')) {
  db.exec(`
    ALTER TABLE meeting_messages ADD COLUMN file_name TEXT;
    ALTER TABLE meeting_messages ADD COLUMN file_url TEXT;
    ALTER TABLE meeting_messages ADD COLUMN file_mime TEXT;
    ALTER TABLE meeting_messages ADD COLUMN file_size INTEGER;
  `);
}

const doctorColumns = db
  .prepare('PRAGMA table_info(doctors)')
  .all()
  .map((column) => column.name);

if (doctorColumns.includes('license_no')) {
  db.exec(`
    CREATE TABLE doctors_migrated (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      specialty TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '/icons/logo.svg',
      created_at TEXT NOT NULL
    );

    INSERT INTO doctors_migrated (
      id, email, full_name, specialty, password_hash, image_url, created_at
    )
    SELECT
      id, email, full_name, specialty, password_hash, image_url, created_at
    FROM doctors;

    DROP TABLE doctors;
    ALTER TABLE doctors_migrated RENAME TO doctors;
  `);
}

module.exports = db;
