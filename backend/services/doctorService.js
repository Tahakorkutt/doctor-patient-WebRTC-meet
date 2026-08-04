const DoctorModel = require('../models/Doctor');

class DoctorService {
  listDoctors(specialty) {
    return DoctorModel.getAll(specialty);
  }

  listSpecialties() {
    return DoctorModel.getSpecialties();
  }
}

module.exports = new DoctorService();
