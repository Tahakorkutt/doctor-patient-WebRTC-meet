const errorMessages = {
  MISSING_FIELDS: 'Required fields are missing.',
  WEAK_PASSWORD: 'Password must be at least 6 characters.',
  EMAIL_EXISTS: 'This email is already registered.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  USER_NOT_FOUND: 'User not found.',
  INVALID_TOKEN: 'Invalid or expired token.',
  FORBIDDEN: 'You are not allowed to access this resource.',
  MEETING_NOT_FOUND: 'Meeting not found.',
  MEETING_ENDED: 'This meeting has ended.',
  PATIENT_NOT_FOUND: 'Patient not found.',
  DOCTOR_NOT_FOUND: 'Doctor not found.',
  DOCTOR_NOT_SELECTED: 'Randevu oluşturmak için önce doktor seçmelisiniz.',
  INVALID_DATE: 'Geçersiz tarih.',
  PAST_DATE: 'Randevu tarihi gelecekte olmalıdır.',
  NOTIFICATION_NOT_FOUND: 'Bildirim bulunamadı.',
  PAYMENT_NOT_CONFIGURED: 'Ödeme sistemi yapılandırılmamış.',
  PAYMENT_INIT_FAILED: 'Ödeme başlatılamadı.',
  PAYMENT_NOT_FOUND: 'Ödeme kaydı bulunamadı.',
  PAYMENT_REQUIRED: 'Görüşmeye katılmak için ödeme yapmalısınız.',
  INVALID_CARD: 'Kart bilgileri geçersiz.',
  INVALID_SMS_CODE: 'SMS doğrulama kodu gerekli.',
  PAYMENT_SESSION_EXPIRED: 'Doğrulama süresi doldu. Lütfen tekrar deneyin.',
  PAYMENT_VERIFICATION_FAILED: '3D Secure doğrulaması başarısız.',
  UNSUPPORTED_FILE_TYPE: 'Bu dosya türü desteklenmiyor.',
  FILE_TOO_LARGE: 'Dosya boyutu en fazla 10 MB olabilir.',
};

const statusMap = {
  MISSING_FIELDS: 400,
  WEAK_PASSWORD: 400,
  EMAIL_EXISTS: 409,
  INVALID_CREDENTIALS: 401,
  USER_NOT_FOUND: 404,
  INVALID_TOKEN: 401,
  FORBIDDEN: 403,
  MEETING_NOT_FOUND: 404,
  MEETING_ENDED: 410,
  PATIENT_NOT_FOUND: 404,
  DOCTOR_NOT_FOUND: 404,
  DOCTOR_NOT_SELECTED: 400,
  INVALID_DATE: 400,
  PAST_DATE: 400,
  NOTIFICATION_NOT_FOUND: 404,
  PAYMENT_NOT_CONFIGURED: 503,
  PAYMENT_INIT_FAILED: 502,
  PAYMENT_NOT_FOUND: 404,
  PAYMENT_REQUIRED: 402,
  INVALID_CARD: 400,
  INVALID_SMS_CODE: 400,
  PAYMENT_SESSION_EXPIRED: 410,
  PAYMENT_VERIFICATION_FAILED: 402,
  UNSUPPORTED_FILE_TYPE: 400,
  FILE_TOO_LARGE: 400,
};

const handleError = (res, error) => {
  console.error(error);

  let code = error.message;
  if (error.code === 'LIMIT_FILE_SIZE') {
    code = 'FILE_TOO_LARGE';
  }

  const message = errorMessages[code] || error.message || 'Bir hata oluştu.';

  return res.status(statusMap[code] || 500).json({
    success: false,
    message,
  });
};

module.exports = {
  handleError,
};
