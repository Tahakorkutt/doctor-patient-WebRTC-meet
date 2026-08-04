const bcrypt = require('bcryptjs');

const AdminModel = require('../models/Admin');
const TokenService = require('./tokenService');

const ROLE = 'admin';

class AdminAuthService {
  async register({ email, fullName, password }) {
    if (!email || !fullName || !password) {
      throw new Error('MISSING_FIELDS');
    }

    if (password.length < 6) {
      throw new Error('WEAK_PASSWORD');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = AdminModel.create({
      email,
      fullName,
      passwordHash,
    });
    const token = TokenService.createToken(user, ROLE);

    return { user, token };
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new Error('MISSING_FIELDS');
    }

    const record = AdminModel.findByEmail(email);

    if (!record) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const isValidPassword = await bcrypt.compare(password, record.passwordHash);

    if (!isValidPassword) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const user = AdminModel.toPublic(record);
    const token = TokenService.createToken(user, ROLE);

    return { user, token };
  }

  getProfile(userId) {
    const record = AdminModel.findById(userId);

    if (!record) {
      throw new Error('USER_NOT_FOUND');
    }

    return AdminModel.toPublic(record);
  }
}

module.exports = new AdminAuthService();
