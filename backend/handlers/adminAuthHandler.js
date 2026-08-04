const adminAuthService = require('../services/adminAuthService');
const { handleError } = require('../utils/errorHandler');

const register = async (req, res) => {
  try {
    const { email, fullName, password } = req.body;
    const result = await adminAuthService.register({
      email,
      fullName,
      password,
    });

    return res.status(201).json({ success: true, data: result });
  } catch (error) {
    return handleError(res, error);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await adminAuthService.login({ email, password });
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return handleError(res, error);
  }
};


const me = async (req, res) => {
  try {
    const user = adminAuthService.getProfile(req.user.userId);
    return res.status(200).json({ success: true, data: { user } });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = { register, login, me };
