const patientAuthService = require('../services/patientAuthService');
const { handleError } = require('../utils/errorHandler');

const register = async (req, res) => {
  try {
    const { email, username, password } = req.body;
    const result = await patientAuthService.register({ email, username, password });

    return res.status(201).json({ success: true, data: result });
  } catch (error) {
    return handleError(res, error);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await patientAuthService.login({ email, password });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return handleError(res, error);
  }
};

const me = async (req, res) => {
  try {
    const user = patientAuthService.getProfile(req.user.userId);
    return res.status(200).json({ success: true, data: { user } });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = { register, login, me };
