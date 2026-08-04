const doctorService = require('../services/doctorService');
const { handleError } = require('../utils/errorHandler');

const listDoctors = (req, res) => {
  try {
    const { specialty } = req.query;
    const doctors = doctorService.listDoctors(
      typeof specialty === 'string' ? specialty : undefined,
    );

    return res.status(200).json({
      success: true,
      data: { doctors },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const listSpecialties = (_req, res) => {
  try {
    const specialties = doctorService.listSpecialties();

    return res.status(200).json({
      success: true,
      data: { specialties },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  listDoctors,
  listSpecialties,
};
