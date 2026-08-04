const bcrypt = require('bcryptjs');

const DoctorModel = require('../models/Doctor');
const TokenService = require('./tokenService');

const ROLE = 'doctor';

class DoctorAuthService {
  async register({ email, fullName, specialty, password }) {
    if (!email || !fullName || !specialty || !password) {
      throw new Error('MISSING_FIELDS');
    }

    if (password.length < 6) {
      throw new Error('WEAK_PASSWORD');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = DoctorModel.create({
      email,
      fullName,
      specialty,
      passwordHash,
    });
    const token = TokenService.createToken(user, ROLE);

    return { user, token };
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new Error('MISSING_FIELDS');
    }

    const record = DoctorModel.findByEmail(email);

    if (!record) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const isValidPassword = await bcrypt.compare(password, record.passwordHash);

    if (!isValidPassword) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const user = DoctorModel.toPublic(record);
    const token = TokenService.createToken(user, ROLE);

    return { user, token };
  }

  getProfile(userId) {
    const record = DoctorModel.findById(userId);

    if (!record) {
      throw new Error('USER_NOT_FOUND');
    }

    return DoctorModel.toPublic(record);
  }
}

module.exports = new DoctorAuthService();
