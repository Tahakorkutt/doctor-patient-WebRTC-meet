const doctorAuthService = require('../services/doctorAuthService');
const { handleError } = require('../utils/errorHandler');

const register = async (req, res) => {
  try {
    const { email, fullName, specialty, password } = req.body;
    const result = await doctorAuthService.register({
      email,
      fullName,
      specialty,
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
    const result = await doctorAuthService.login({ email, password });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return handleError(res, error);
  }
};

const me = async (req, res) => {
  try {
    const user = doctorAuthService.getProfile(req.user.userId);
    return res.status(200).json({ success: true, data: { user } });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = { register, login, me };
