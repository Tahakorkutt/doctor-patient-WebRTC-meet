const express = require('express');

const paymentHandler = require('../handlers/paymentHandler');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/callback', paymentHandler.paymentCallback);
router.post('/3ds-callback', paymentHandler.threeDSCallback);

router.get(
  '/meetings/:meetingId/status',
  authMiddleware('patient'),
  paymentHandler.getMeetingPaymentStatus,
);

router.post(
  '/meetings/:meetingId/initiate',
  authMiddleware('patient'),
  paymentHandler.initiateMeetingPayment,
);

router.post(
  '/meetings/:meetingId/card',
  authMiddleware('patient'),
  paymentHandler.initializeCardPayment,
);

router.post(
  '/3ds/:sessionId/verify',
  authMiddleware('patient'),
  paymentHandler.verifyThreeDSSms,
);

module.exports = router;
