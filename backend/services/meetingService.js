const DoctorModel = require('../models/Doctor');
const MeetingMessageModel = require('../models/MeetingMessage');
const MeetingModel = require('../models/Meeting');
const MeetingSignalModel = require('../models/MeetingSignal');
const PatientModel = require('../models/Patient');
const PatientSelectionModel = require('../models/PatientSelection');

class MeetingService {
  async enrichMeeting(meeting) {
    const doctor = DoctorModel.findById(meeting.doctorId);
    const patient = PatientModel.findById(meeting.patientId);

    return {
      ...meeting,
      doctor: doctor ? DoctorModel.toPublic(doctor) : null,
      patient: patient ? PatientModel.toPublic(patient) : null,
    };
  }

  assertParticipant(meeting, userId, role) {
    if (!meeting) {
      throw new Error('MEETING_NOT_FOUND');
    }

    if (meeting.status !== 'active') {
      throw new Error('MEETING_ENDED');
    }

    const isDoctor = role === 'doctor' && meeting.doctorId === userId;
    const isPatient = role === 'patient' && meeting.patientId === userId;

    if (!isDoctor && !isPatient) {
      throw new Error('FORBIDDEN');
    }
  }

  async createMeeting(doctorId, patientId) {
    const patient = PatientModel.findById(patientId);

    if (!patient) {
      throw new Error('PATIENT_NOT_FOUND');
    }

    const activeMeetings = MeetingModel.findActiveForDoctor(doctorId);

    for (const meeting of activeMeetings) {
      MeetingSignalModel.deleteByMeetingId(meeting.id);
      MeetingModel.endMeeting(meeting.id);
    }

    const patientActiveMeetings = MeetingModel.findActiveForPatient(patientId).filter(
      (meeting) => meeting.doctorId === doctorId,
    );

    for (const meeting of patientActiveMeetings) {
      MeetingSignalModel.deleteByMeetingId(meeting.id);
      MeetingModel.endMeeting(meeting.id);
    }

    const meeting = MeetingModel.create({ doctorId, patientId });
    return this.enrichMeeting(meeting);
  }

  async getMeetingForUser(meetingId, userId, role) {
    const meeting = MeetingModel.findById(meetingId);
    this.assertParticipant(meeting, userId, role);
    return this.enrichMeeting(meeting);
  }


  async getActiveMeetingForDoctor(doctorId) {
    const meetings = MeetingModel.findActiveForDoctor(doctorId);
    if (!meetings.length) return null;
    return this.enrichMeeting(meetings[0]);
  }

  async getActiveMeetingForPatient(patientId) {
    const meetings = MeetingModel.findActiveForPatient(patientId);
    if (!meetings.length) return null;

    const selection = PatientSelectionModel.findByPatient(patientId);
    const preferred = selection
      ? meetings.find((meeting) => meeting.doctorId === selection.doctorId)
      : null;

    return this.enrichMeeting(preferred || meetings[0]);
  }


  async getMeetingsForPatient(patientId) {
    const meetings = MeetingModel.findByPatient(patientId);
    return Promise.all(meetings.map((meeting) => this.enrichMeeting(meeting)));
  }
  


  async endMeeting(meetingId, userId, role) {
    const meeting = MeetingModel.findById(meetingId);

    if (!meeting) {
      throw new Error('MEETING_NOT_FOUND');
    }

    if (role !== 'doctor' || meeting.doctorId !== userId) {
      throw new Error('FORBIDDEN');
    }

    const ended = MeetingModel.endMeeting(meetingId);
    return this.enrichMeeting(ended);
  }

  addMessage(meetingId, userId, role, senderName, content, file = null) {
    const meeting = MeetingModel.findById(meetingId);
    this.assertParticipant(meeting, userId, role);

    const hasText = Boolean(content?.trim());
    const hasFile = Boolean(file?.fileUrl);

    if (!hasText && !hasFile) {
      throw new Error('MISSING_FIELDS');
    }

    return MeetingMessageModel.create({
      meetingId,
      senderId: userId,
      senderRole: role,
      senderName,
      content: hasText ? content.trim() : file?.fileName || '',
      fileName: file?.fileName || null,
      fileUrl: file?.fileUrl || null,
      fileMime: file?.fileMime || null,
      fileSize: file?.fileSize ?? null,
    });
  }

  getMessages(meetingId, userId, role, since) {
    const meeting = MeetingModel.findById(meetingId);
    this.assertParticipant(meeting, userId, role);
    return MeetingMessageModel.findByMeeting(meetingId, since);
  }

  
  addSignal(meetingId, userId, role, signalType, payload) {
    const meeting = MeetingModel.findById(meetingId);
    this.assertParticipant(meeting, userId, role);

    return MeetingSignalModel.create({
      meetingId,
      senderId: userId,
      signalType,
      payload,
    });
  }

  getSignals(meetingId, userId, role, since) {
    const meeting = MeetingModel.findById(meetingId);
    this.assertParticipant(meeting, userId, role);
    return MeetingSignalModel.findByMeeting(meetingId, since, userId);
  }



  clearOwnSignals(meetingId, userId, role) {
    const meeting = MeetingModel.findById(meetingId);
    this.assertParticipant(meeting, userId, role);
    MeetingSignalModel.deleteByMeetingAndSender(meetingId, userId);
    return { cleared: true };
  }

  savePatientSelection(patientId, doctorId) {
    const doctor = DoctorModel.findById(doctorId);

    if (!doctor) {
      throw new Error('DOCTOR_NOT_FOUND');
    }

    return PatientSelectionModel.upsert({ patientId, doctorId });
  }
}

module.exports = new MeetingService();
