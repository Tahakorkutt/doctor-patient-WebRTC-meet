const adminService = require('../services/adminService');
const { handleError } = require('../utils/errorHandler');

const getDashboard = (req, res) => {
  try {
    const dashboard = adminService.getDashboard();
    return res.status(200).json({ success: true, data: dashboard });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = { getDashboard };
