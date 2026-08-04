const meetingService = require('../services/meetingService');
const { handleError } = require('../utils/errorHandler');

const createMeeting = async (req, res) => {
  try {
    const { patientId } = req.body;

    if (!patientId) {
      throw new Error('MISSING_FIELDS');
    }

    const meeting = await meetingService.createMeeting(
      req.user.userId,
      patientId,
    );

    return res.status(201).json({ success: true, data: { meeting } });
  } catch (error) {
    return handleError(res, error);
  }
};

const getActiveMeeting = async (req, res) => {
  try {
    const meeting = await meetingService.getActiveMeetingForDoctor(
      req.user.userId,
    );

    return res.status(200).json({ success: true, data: { meeting } });
  } catch (error) {
    return handleError(res, error);
  }
};



const getMeeting = async (req, res) => {
  try {
    const meeting = await meetingService.getMeetingForUser(
      req.params.id,
      req.user.userId,
      req.user.role,
    );

    return res.status(200).json({ success: true, data: { meeting } });
  } catch (error) {
    return handleError(res, error);
  }
};

const endMeeting = async (req, res) => {
  try {
    const meeting = await meetingService.endMeeting(
      req.params.id,
      req.user.userId,
      req.user.role,
    );

    return res.status(200).json({ success: true, data: { meeting } });
  } catch (error) {
    return handleError(res, error);
  }
};

const getMessages = (req, res) => {
  try {
    const messages = meetingService.getMessages(
      req.params.id,
      req.user.userId,
      req.user.role,
      req.query.since,
    );

    return res.status(200).json({ success: true, data: { messages } });
  } catch (error) {
    return handleError(res, error);
  }
};

const sendMessage = (req, res) => {
  try {
    const { content, senderName } = req.body;

    const message = meetingService.addMessage(
      req.params.id,
      req.user.userId,
      req.user.role,
      senderName,
      content,
    ); 

    return res.status(201).json({ success: true, data: { message } });
  } catch (error) {
    return handleError(res, error);
  }
};

const sendFileMessage = (req, res) => {
  try {
    if (!req.file) {
      throw new Error('MISSING_FIELDS');
    }

    const senderName = req.body.senderName || 'Kullanıcı';
    const content = req.body.content || '';
    const fileUrl = `/uploads/meetings/${req.file.filename}`;

    const message = meetingService.addMessage(
      req.params.id,
      req.user.userId,
      req.user.role,
      senderName,
      content,
      {
        fileName: req.file.originalname,
        fileUrl,
        fileMime: req.file.mimetype,
        fileSize: req.file.size,
      },
    );

    return res.status(201).json({ success: true, data: { message } });
  } catch (error) {
    return handleError(res, error);
  }
};

const getSignals = (req, res) => {
  try {
    const signals = meetingService.getSignals(
      req.params.id,
      req.user.userId,
      req.user.role,
      req.query.since,
    );

    return res.status(200).json({ success: true, data: { signals } });
  } catch (error) {
    return handleError(res, error);
  }
};

const sendSignal = (req, res) => {
  try {
    const { signalType, payload } = req.body;

    const signal = meetingService.addSignal(
      req.params.id,
      req.user.userId,
      req.user.role,
      signalType,
      payload,
    );

    return res.status(201).json({ success: true, data: { signal } });
  } catch (error) {
    return handleError(res, error);
  }
};

const clearSignals = (req, res) => {
  try {
    const result = meetingService.clearOwnSignals(
      req.params.id,
      req.user.userId,
      req.user.role,
    );

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return handleError(res, error);
  }
};

const saveSelection = (req, res) => {
  try {
    const { doctorId } = req.body;

    if (!doctorId) {
      throw new Error('MISSING_FIELDS');
    }

    const selection = meetingService.savePatientSelection(
      req.user.userId,
      doctorId,
    );

    return res.status(200).json({ success: true, data: { selection } });
  } catch (error) {
    return handleError(res, error);
  }
};

const getPatientActiveMeeting = async (req, res) => {
  try {
    const meeting = await meetingService.getActiveMeetingForPatient(
      req.user.userId,
    );

    return res.status(200).json({ success: true, data: { meeting } });
  } catch (error) {
    return handleError(res, error);
  }
};

const getPatientMeetings = async (req, res) => {
  try {
    const meetings = await meetingService.getMeetingsForPatient(
      req.user.userId,
    );

    return res.status(200).json({ success: true, data: { meetings } });
  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  createMeeting,
  getActiveMeeting,
  getMeeting,
  endMeeting,
  getMessages,
  sendMessage,
  sendFileMessage,
  getSignals,
  sendSignal,
  clearSignals,
  saveSelection,
  getPatientActiveMeeting,
  getPatientMeetings,
};
