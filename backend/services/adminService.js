const DoctorModel = require('../models/Doctor');
const MeetingModel = require('../models/Meeting');
const PatientModel = require('../models/Patient');

const formatDuration = (startIso, endIso) => {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();

  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return '—';
  }

  const totalSeconds = Math.floor((end - start) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}s ${minutes}dk`;
  }

  if (minutes > 0) {
    return `${minutes}dk ${seconds}sn`;
  }

  return `${seconds}sn`;
};

class AdminService {
  getDashboard() {
    const doctors = DoctorModel.getAll();
    const patients = PatientModel.getAll();
    const meetings = MeetingModel.getAll();

    const enrichedMeetings = meetings.map((meeting) => {
      const doctor = DoctorModel.findById(meeting.doctorId);
      const patient = PatientModel.findById(meeting.patientId);

      return {
        id: meeting.id,
        doctorId: meeting.doctorId,
        patientId: meeting.patientId,
        doctorName: doctor?.fullName || 'Bilinmeyen doktor',
        patientName: patient?.username || 'Bilinmeyen hasta',
        status: meeting.status,
        startedAt: meeting.createdAt,
        endedAt: meeting.endedAt,
        duration: formatDuration(meeting.createdAt, meeting.endedAt),
      };
    });

    const activeMeetings = enrichedMeetings.filter(
      (meeting) => meeting.status === 'active',
    ).length;
    const endedMeetings = enrichedMeetings.filter(
      (meeting) => meeting.status === 'ended',
    ).length;

    return {
      stats: {
        totalDoctors: doctors.length,
        totalPatients: patients.length,
        totalMeetings: enrichedMeetings.length,
        activeMeetings,
        endedMeetings,
      },
      meetings: enrichedMeetings,
      doctors: doctors.map((doctor) => ({
        id: doctor.id,
        fullName: doctor.fullName,
        email: doctor.email,
        specialty: doctor.specialty,
        createdAt: doctor.createdAt,
      })),
      patients: patients.map((patient) => ({
        id: patient.id,
        username: patient.username,
        email: patient.email,
        createdAt: patient.createdAt,
      })),
    };
  }
}

module.exports = new AdminService();
