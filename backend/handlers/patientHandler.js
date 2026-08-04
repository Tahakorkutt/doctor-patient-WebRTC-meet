const patientService = require('../services/patientService');
const { handleError } = require('../utils/errorHandler');

const listPatients = (_req, res) => {
  try {
    const patients = patientService.listPatients();

    return res.status(200).json({
      success: true,
      data: { patients },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  listPatients,
};
