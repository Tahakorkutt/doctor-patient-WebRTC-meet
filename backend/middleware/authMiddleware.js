const TokenService = require('../services/tokenService');

const authMiddleware = (requiredRole = null) => (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = TokenService.verifyToken(token);

    if (requiredRole && payload.role !== requiredRole) {
      const error = new Error('FORBIDDEN');
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to access this resource.',
      });
    }

    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
};

module.exports = authMiddleware;
