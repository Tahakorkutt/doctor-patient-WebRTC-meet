const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'yoom-dev-secret';
const JWT_EXPIRES_IN = '7d';

class TokenService {
  createToken(user, role) {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN },
    );
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch {
      throw new Error('INVALID_TOKEN');
    }
  }
}

module.exports = new TokenService();
