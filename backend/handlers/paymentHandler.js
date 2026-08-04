const paymentService = require('../services/paymentService');
const { handleError } = require('../utils/errorHandler');

const getMeetingPaymentStatus = (req, res) => {
  try {
    const status = paymentService.getPaymentStatus(
      req.user.userId,
      req.params.meetingId,
    );

    return res.status(200).json({ success: true, data: status });
  } catch (error) {
    return handleError(res, error);
  }
};

const initiateMeetingPayment = async (req, res) => {
  try {
    const ipAddress =
      req.headers['x-forwarded-for']?.toString().split(',')[0] ||
      req.socket.remoteAddress ||
      '85.34.78.112';

    const result = await paymentService.initiatePayment(
      req.user.userId,
      req.params.meetingId,
      ipAddress,
    );

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return handleError(res, error);
  }
};

const initializeCardPayment = async (req, res) => {
  try {
    const ipAddress =
      req.headers['x-forwarded-for']?.toString().split(',')[0] ||
      req.socket.remoteAddress ||
      '85.34.78.112';

    const result = await paymentService.initializeCardPayment(
      req.user.userId,
      req.params.meetingId,
      req.body,
      ipAddress,
    );

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return handleError(res, error);
  }
};

const verifyThreeDSSms = async (req, res) => {
  try {
    const result = await paymentService.verifyThreeDSSms(
      req.user.userId,
      req.params.sessionId,
      req.body.smsCode,
    ); 
    return res.status(200).json({ success: true, data: result });
  } catch (error) { 
    return handleError(res, error);
  }
};  
  


const paymentCallback = async (req, res) => {
  try {
    const token = req.body.token;

    if (!token) {
      return res.redirect(paymentService.getCallbackRedirect('', false));
    }
  
    const result = await paymentService.completePayment(token);
    return res.redirect(
      paymentService.getCallbackRedirect(result.meetingId, result.success),
    );
  } catch {
    const meetingId = req.body.conversationId || '';
    return res.redirect(paymentService.getCallbackRedirect(meetingId, false));
  }
}; 

const threeDSCallback = async (req, res) => {
  try {
    const result = await paymentService.completeThreeDSCallback(req.body);

    return res.redirect(
      paymentService.getCallbackRedirect(result.meetingId, result.success),
    );
  } catch {
    const meetingId = req.body.conversationId || '';
    return res.redirect(paymentService.getCallbackRedirect(meetingId, false));
  }
};

module.exports = {
  getMeetingPaymentStatus,
  initiateMeetingPayment,
  initializeCardPayment,
  verifyThreeDSSms,
  paymentCallback,
  threeDSCallback,
};
