const PatientModel = require('../models/Patient');

class PatientService {
  listPatients() {
    return PatientModel.getAll();
  }
}

module.exports = new PatientService();
