const Iyzipay = require('iyzipay');
const { v4: uuidv4 } = require('uuid');

const MeetingModel = require('../models/Meeting');
const PatientModel = require('../models/Patient');
const PaymentModel = require('../models/Payment');
const PaymentThreeDSSessionModel = require('../models/PaymentThreeDSSession');

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000';
const PAYMENT_AMOUNT = process.env.PAYMENT_AMOUNT || '200.00';
const IS_SANDBOX = (process.env.IYZICO_URI || 'https://sandbox-api.iyzipay.com').includes(
  'sandbox',
);

const getIyzipay = () =>
  new Iyzipay({
    apiKey: process.env.IYZICO_API_KEY,
    secretKey: process.env.IYZICO_SECRET_KEY,
    uri: process.env.IYZICO_URI || 'https://sandbox-api.iyzipay.com',
  });

const callIyzico = (runner) =>
  new Promise((resolve, reject) => {
    runner((error, result) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(result);
    });
  });

const toAscii = (value) =>
  value
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/[^\x00-\x7F]/g, '');

const splitName = (fullName) => {
  const safeName = toAscii(fullName.trim());
  const parts = safeName.split(/\s+/).filter(Boolean);
  const name = parts[0] || 'Hasta';
  const surname = parts.slice(1).join(' ') || 'Kullanici';

  return { name, surname };
};

const normalizeBuyerId = (patientId) =>
  patientId.replace(/-/g, '').slice(0, 20);

const normalizeIp = (ipAddress) => {
  if (
    !ipAddress ||
    ipAddress === '::1' ||
    ipAddress === '127.0.0.1' ||
    ipAddress.startsWith('::ffff:')
  ) {
    return '85.34.78.112';
  }

  return ipAddress;
};

const parseHtmlForm = (html) => {
  const actionMatch = html.match(/<form[^>]*action=["']([^"']+)["']/i);
  const action =
    actionMatch?.[1] && actionMatch[1] !== 'null' ? actionMatch[1] : '';
  const fields = {};
  const inputRegex = /<input[^>]*>/gi;
  let match;

  while ((match = inputRegex.exec(html)) !== null) {
    const tag = match[0];
    const nameMatch = tag.match(/name=["']([^"']+)["']/i);

    if (!nameMatch) {
      continue;
    }

    const typeMatch = tag.match(/type=["']([^"']+)["']/i);
    const type = typeMatch?.[1]?.toLowerCase() || 'text';

    if (type !== 'hidden') {
      continue;
    }

    const valueMatch = tag.match(/value=["']([^"']*)["']/i);
    fields[nameMatch[1]] = valueMatch?.[1] || '';
  }

  const sandboxCodeMatch = html.match(/sms code\s*\((\d+)\)/i);

  return {
    action,
    fields,
    sandboxCode: sandboxCodeMatch?.[1] || null,
  };
};

const postHtmlForm = async (action, fields) => {
  if (!action) {
    throw new Error('PAYMENT_INIT_FAILED');
  }

  const response = await fetch(action, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(fields).toString(),
    redirect: 'manual',
  });

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get('location');

    if (location) {
      const redirectResponse = await fetch(location);
      return redirectResponse.text();
    }
  }

  return response.text();
};

const extractCallbackFields = (html) => {
  const { action, fields } = parseHtmlForm(html);

  if (
    action.includes('/payments/3ds-callback') ||
    action.includes('/payments/callback')
  ) {
    return fields;
  }

  return null;
};

const followCallbackChain = async (html, depth = 0) => {
  if (depth > 6) {
    throw new Error('PAYMENT_INIT_FAILED');
  }

  const callbackFields = extractCallbackFields(html);

  if (callbackFields) {
    return callbackFields;
  }

  const { action, fields } = parseHtmlForm(html);

  if (!action) {
    const paymentIdMatch = html.match(/paymentId["'\s:=]+(\d+)/i);

    if (paymentIdMatch) {
      return {
        paymentId: paymentIdMatch[1],
        status: 'success',
        mdStatus: '1',
      };
    }

    throw new Error('PAYMENT_INIT_FAILED');
  }

  const nextHtml = await postHtmlForm(action, fields);
  return followCallbackChain(nextHtml, depth + 1);
};

class PaymentService {
  assertConfigured() {
    if (!process.env.IYZICO_API_KEY || !process.env.IYZICO_SECRET_KEY) {
      throw new Error('PAYMENT_NOT_CONFIGURED');
    }
  }

  assertPatientMeeting(patientId, meetingId) {
    const meeting = MeetingModel.findById(meetingId);

    if (!meeting) {
      throw new Error('MEETING_NOT_FOUND');
    }

    if (meeting.patientId !== patientId) {
      throw new Error('FORBIDDEN');
    }

    if (meeting.status !== 'active') {
      throw new Error('MEETING_ENDED');
    }

    return meeting;
  }

  preparePaymentRecord(patientId, meetingId) {
    const existing = PaymentModel.findByPatientAndMeeting(patientId, meetingId);

    if (existing?.status === 'paid') {
      return { paid: true, payment: existing };
    }

    const conversationId = uuidv4();
    let payment = existing;

    if (payment) {
      PaymentModel.updateConversationId(payment.id, conversationId);
      payment = PaymentModel.findById(payment.id);
    } else {
      payment = PaymentModel.create({
        patientId,
        meetingId,
        amount: PAYMENT_AMOUNT,
        currency: 'TRY',
        conversationId,
      });
    }

    return { paid: false, payment };
  }

  buildBuyerRequest(patient, payment, meetingId, ipAddress) {
    const { name, surname } = splitName(patient.username);
    const contactName = toAscii(patient.username) || `${name} ${surname}`;
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

    return {
      locale: Iyzipay.LOCALE.TR,
      conversationId: payment.conversationId,
      price: PAYMENT_AMOUNT,
      paidPrice: PAYMENT_AMOUNT,
      currency: Iyzipay.CURRENCY.TRY,
      basketId: meetingId.replace(/-/g, '').slice(0, 20),
      paymentChannel: Iyzipay.PAYMENT_CHANNEL.WEB,
      paymentGroup: Iyzipay.PAYMENT_GROUP.PRODUCT,
      callbackUrl: `${API_BASE_URL}/api/patient/payments/3ds-callback`,
      enabledInstallments: [1],
      buyer: {
        id: normalizeBuyerId(patient.id),
        name,
        surname,
        gsmNumber: '+905555555555',
        email: patient.email,
        identityNumber: '74300864791',
        lastLoginDate: now,
        registrationDate: now,
        registrationAddress: 'Istanbul Turkiye',
        ip: normalizeIp(ipAddress),
        city: 'Istanbul',
        country: 'Turkey',
        zipCode: '34732',
      },
      shippingAddress: {
        contactName,
        city: 'Istanbul',
        country: 'Turkey',
        address: 'Istanbul Turkiye',
        zipCode: '34732',
      },
      billingAddress: {
        contactName,
        city: 'Istanbul',
        country: 'Turkey',
        address: 'Istanbul Turkiye',
        zipCode: '34732',
      },
      basketItems: [
        {
          id: 'MEETING',
          name: 'Online Muayene Gorusmesi',
          category1: 'Saglik',
          category2: 'Telehealth',
          itemType: Iyzipay.BASKET_ITEM_TYPE.VIRTUAL,
          price: PAYMENT_AMOUNT,
        },
      ],
    };
  }

  getPaymentStatus(patientId, meetingId) {
    this.assertPatientMeeting(patientId, meetingId);

    const payment = PaymentModel.findByPatientAndMeeting(patientId, meetingId);

    return {
      paid: payment?.status === 'paid',
      payment,
      amount: PAYMENT_AMOUNT,
      currency: 'TRY',
    };
  }

  async initializeCardPayment(patientId, meetingId, card, ipAddress = '85.34.78.112') {
    this.assertConfigured();
    this.assertPatientMeeting(patientId, meetingId);

    const paymentState = this.preparePaymentRecord(patientId, meetingId);

    if (paymentState.paid) {
      return paymentState;
    }

    const patient = PatientModel.findById(patientId);

    if (!patient) {
      throw new Error('USER_NOT_FOUND');
    }

    const cardHolderName = toAscii(card.cardHolderName?.trim() || '');
    const cardNumber = card.cardNumber?.replace(/\s/g, '') || '';
    const expireMonth = card.expireMonth?.padStart(2, '0');
    const expireYear = card.expireYear?.length === 2
      ? `20${card.expireYear}`
      : card.expireYear;
    const cvc = card.cvc?.trim() || '';

    if (!cardHolderName || cardNumber.length < 15 || !expireMonth || !expireYear || cvc.length < 3) {
      throw new Error('INVALID_CARD');
    }

    const request = {
      ...this.buildBuyerRequest(patient, paymentState.payment, meetingId, ipAddress),
      installment: 1,
      paymentCard: {
        cardHolderName,
        cardNumber,
        expireMonth,
        expireYear,
        cvc,
        registerCard: '0',
      },
    };

    const iyzipay = getIyzipay();
    const initResult = await callIyzico((callback) =>
      iyzipay.threedsInitialize.create(request, callback),
    );

    if (initResult.status !== 'success' || !initResult.threeDSHtmlContent) {
      console.error(
        'iyzico 3ds init failed:',
        initResult.errorCode,
        initResult.errorMessage,
      );
      throw new Error(initResult.errorMessage || 'PAYMENT_INIT_FAILED');
    }

    const initHtml = Buffer.from(initResult.threeDSHtmlContent, 'base64').toString(
      'utf8',
    );
    const initForm = parseHtmlForm(initHtml);
    const smsPageHtml = await postHtmlForm(initForm.action, initForm.fields);
    const smsForm = parseHtmlForm(smsPageHtml);

    if (!smsForm.action) {
      throw new Error('PAYMENT_INIT_FAILED');
    }

    const session = PaymentThreeDSSessionModel.create({
      paymentId: paymentState.payment.id,
      patientId,
      meetingId,
      iyzicoPaymentId: String(initResult.paymentId),
      conversationId: paymentState.payment.conversationId,
      confirmUrl: smsForm.action,
      formFields: smsForm.fields,
      sandboxHint: IS_SANDBOX ? smsForm.sandboxCode : null,
    });

    return {
      paid: false,
      sessionId: session.id,
      maskedPhone: '+90 5** *** ** 55',
      sandboxHint: IS_SANDBOX ? session.sandboxHint : undefined,
      amount: PAYMENT_AMOUNT,
      currency: 'TRY',
    };
  }

  async verifyThreeDSSms(patientId, sessionId, smsCode) {
    this.assertConfigured();

    const session = PaymentThreeDSSessionModel.findById(sessionId);

    if (!session || session.patientId !== patientId) {
      throw new Error('PAYMENT_NOT_FOUND');
    }

    if (new Date(session.expiresAt) < new Date()) {
      PaymentThreeDSSessionModel.deleteById(sessionId);
      throw new Error('PAYMENT_SESSION_EXPIRED');
    }

    const normalizedCode = smsCode?.trim();

    if (!normalizedCode) {
      throw new Error('INVALID_SMS_CODE');
    }

    const confirmHtml = await postHtmlForm(session.confirmUrl, {
      ...session.formFields,
      smsCode: normalizedCode,
    });

    const callbackFields = await followCallbackChain(confirmHtml);
    const isSuccessful =
      callbackFields.status === 'success' || callbackFields.mdStatus === '1';

    if (!isSuccessful) {
      throw new Error('PAYMENT_VERIFICATION_FAILED');
    }

    const authPayload = {
      locale: Iyzipay.LOCALE.TR,
      conversationId: session.conversationId,
      paymentId: callbackFields.paymentId || session.iyzicoPaymentId,
    };

    if (callbackFields.conversationData) {
      authPayload.conversationData = callbackFields.conversationData;
    }

    const iyzipay = getIyzipay();
    const authResult = await callIyzico((callback) =>
      iyzipay.threedsPayment.create(authPayload, callback),
    );

    if (authResult.status !== 'success') {
      throw new Error(authResult.errorMessage || 'PAYMENT_VERIFICATION_FAILED');
    }

    const updated = PaymentModel.markPaid(session.paymentId);
    PaymentThreeDSSessionModel.deleteById(sessionId);

    return {
      success: true,
      meetingId: session.meetingId,
      payment: updated,
    };
  }

  async initiatePayment(patientId, meetingId, ipAddress = '85.34.78.112') {
    this.assertConfigured();
    this.assertPatientMeeting(patientId, meetingId);

    const existing = PaymentModel.findByPatientAndMeeting(patientId, meetingId);

    if (existing?.status === 'paid') {
      return {
        paid: true,
        payment: existing,
      };
    }

    const patient = PatientModel.findById(patientId);

    if (!patient) {
      throw new Error('USER_NOT_FOUND');
    }

    const paymentState = this.preparePaymentRecord(patientId, meetingId);
    const request = this.buildBuyerRequest(
      patient,
      paymentState.payment,
      meetingId,
      ipAddress,
    );
    request.callbackUrl = `${API_BASE_URL}/api/patient/payments/callback`;

    const iyzipay = getIyzipay();
    const result = await callIyzico((callback) =>
      iyzipay.checkoutFormInitialize.create(request, callback),
    );

    if (result.status !== 'success') {
      console.error(
        'iyzico checkout init failed:',
        result.errorCode,
        result.errorMessage,
      );
      throw new Error(result.errorMessage || 'PAYMENT_INIT_FAILED');
    }

    PaymentModel.updateToken(paymentState.payment.id, result.token);

    return {
      paid: false,
      payment: paymentState.payment,
      checkoutFormContent: result.checkoutFormContent,
      paymentPageUrl: result.paymentPageUrl,
      token: result.token,
      amount: PAYMENT_AMOUNT,
      currency: 'TRY',
    };
  }

  async completeThreeDSCallback(body) {
    const paymentId = body.paymentId;
    const conversationId = body.conversationId;
    const conversationData = body.conversationData;

    if (!paymentId || body.status !== 'success' || body.mdStatus !== '1') {
      throw new Error('PAYMENT_VERIFICATION_FAILED');
    }

    const payment = PaymentModel.findByConversationId(conversationId);

    if (!payment) {
      throw new Error('PAYMENT_NOT_FOUND');
    }

    const authPayload = {
      locale: Iyzipay.LOCALE.TR,
      conversationId,
      paymentId,
    };

    if (conversationData) {
      authPayload.conversationData = conversationData;
    }

    const iyzipay = getIyzipay();
    const authResult = await callIyzico((callback) =>
      iyzipay.threedsPayment.create(authPayload, callback),
    );

    if (authResult.status !== 'success') {
      throw new Error(authResult.errorMessage || 'PAYMENT_VERIFICATION_FAILED');
    }

    const updated = PaymentModel.markPaid(payment.id);

    return {
      success: true,
      meetingId: payment.meetingId,
      payment: updated,
    };
  }

  async completePayment(token) {
    this.assertConfigured();

    const payment = PaymentModel.findByToken(token);

    if (!payment) {
      throw new Error('PAYMENT_NOT_FOUND');
    }

    const iyzipay = getIyzipay();
    const result = await callIyzico((callback) =>
      iyzipay.checkoutForm.retrieve(
        {
          locale: Iyzipay.LOCALE.TR,
          conversationId: payment.conversationId,
          token,
        },
        callback,
      ),
    );

    if (result.paymentStatus === 'SUCCESS') {
      const updated = PaymentModel.markPaid(payment.id);

      return {
        success: true,
        meetingId: payment.meetingId,
        payment: updated,
      };
    }

    return {
      success: false,
      meetingId: payment.meetingId,
      message: result.errorMessage || 'Payment failed.',
    };
  }

  getCallbackRedirect(meetingId, success) {
    const status = success ? 'success' : 'failed';
    return `${CLIENT_URL}/meeting/${meetingId}?payment=${status}`;
  }
}

module.exports = new PaymentService();
