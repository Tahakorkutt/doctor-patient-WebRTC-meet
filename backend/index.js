require('dotenv').config();

const bcrypt = require('bcryptjs');
const cors = require('cors');
const express = require('express');
const path = require('path');

require('./database/db');
const DoctorModel = require('./models/Doctor');
const PatientModel = require('./models/Patient');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

app.use(cors({
  origin: CLIENT_URL,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api', routes);

const seedDemoAccounts = async () => {
  const passwordHash = await bcrypt.hash('password123', 10);

  if (!PatientModel.findByEmail('hasta@yoom.com')) {
    PatientModel.create({
      email: 'hasta@yoom.com',
      username: 'Ayşe Yılmaz',
      passwordHash,
    });
    console.log('Demo patient: hasta@yoom.com / password123');
  }

  if (!DoctorModel.findByEmail('doktor@yoom.com')) {
    DoctorModel.create({
      email: 'doktor@yoom.com',
      fullName: 'Dr. Mehmet Kaya',
      specialty: 'Kardiyoloji',
      passwordHash,
    });
    console.log('Demo doctor: doktor@yoom.com / password123');
  }

  const extraDoctors = [
    {
      email: 'doktor2@yoom.com',
      fullName: 'Dr. Ayşe Demir',
      specialty: 'Dahiliye',
    },
    {
      email: 'doktor3@yoom.com',
      fullName: 'Dr. Can Öztürk',
      specialty: 'Nöroloji',
    },
    {
      email: 'doktor4@yoom.com',
      fullName: 'Dr. Zeynep Arslan',
      specialty: 'Kardiyoloji',
    },
  ];

  for (const doctor of extraDoctors) {
    if (!DoctorModel.findByEmail(doctor.email)) {
      DoctorModel.create({ ...doctor, passwordHash });
    }
  }
};

seedDemoAccounts().then(() => {
  app.listen(PORT, () => {
    console.log(`YOOM backend running on http://localhost:${PORT}`);
  });
});
