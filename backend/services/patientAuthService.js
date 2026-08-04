const bcrypt = require('bcryptjs');

const PatientModel = require('../models/Patient');
const TokenService = require('./tokenService');

const ROLE = 'patient';

class PatientAuthService {
  async register({ email, username, password }) {
    if (!email || !username || !password) {
      throw new Error('MISSING_FIELDS');
    }

    if (password.length < 6) {
      throw new Error('WEAK_PASSWORD');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = PatientModel.create({ email, username, passwordHash });
    const token = TokenService.createToken(user, ROLE);

    return { user, token };
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new Error('MISSING_FIELDS');
    }

    const record = PatientModel.findByEmail(email);

    if (!record) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const isValidPassword = await bcrypt.compare(password, record.passwordHash);

    if (!isValidPassword) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const user = PatientModel.toPublic(record);
    const token = TokenService.createToken(user, ROLE);

    return { user, token };
  }

  getProfile(userId) {
    const record = PatientModel.findById(userId);

    if (!record) {
      throw new Error('USER_NOT_FOUND');
    }

    return PatientModel.toPublic(record);
  }
}

module.exports = new PatientAuthService();
