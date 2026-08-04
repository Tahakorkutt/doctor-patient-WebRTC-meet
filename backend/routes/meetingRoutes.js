const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

const meetingHandler = require('../handlers/meetingHandler');
const authMiddleware = require('../middleware/authMiddleware');
const { handleError } = require('../utils/errorHandler');

const router = express.Router();

const uploadsDir = path.join(__dirname, '..', 'uploads', 'meetings');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).slice(0, 20);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/zip',
    ];

    if (allowed.includes(file.mimetype)) {
      cb(null, true);
      return;
    }

    cb(new Error('UNSUPPORTED_FILE_TYPE'));
  },
});

router.get('/:id', authMiddleware(), meetingHandler.getMeeting);
router.post('/:id/end', authMiddleware('doctor'), meetingHandler.endMeeting);
router.get('/:id/messages', authMiddleware(), meetingHandler.getMessages);
router.post('/:id/messages', authMiddleware(), meetingHandler.sendMessage);
router.post(
  '/:id/messages/file',
  authMiddleware(),
  (req, res, next) => {
    upload.single('file')(req, res, (error) => {
      if (error) {
        return handleError(res, error);
      }
      return next();
    });
  },
  meetingHandler.sendFileMessage,
);
router.get('/:id/signals', authMiddleware(), meetingHandler.getSignals);
router.post('/:id/signals', authMiddleware(), meetingHandler.sendSignal);
router.post('/:id/signals/clear', authMiddleware(), meetingHandler.clearSignals);

module.exports = router;
