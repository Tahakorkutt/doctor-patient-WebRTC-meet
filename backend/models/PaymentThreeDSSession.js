const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class PaymentThreeDSSessionModel {
  create({
    paymentId,
    patientId,
    meetingId,
    iyzicoPaymentId,
    conversationId,
    confirmUrl,
    formFields,
    sandboxHint,
  }) {
    const session = {
      id: uuidv4(),
      paymentId,
      patientId,
      meetingId,
      iyzicoPaymentId,
      conversationId,
      confirmUrl,
      formFields: JSON.stringify(formFields),
      sandboxHint: sandboxHint || null,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO payment_threeds_sessions (
        id, payment_id, patient_id, meeting_id, iyzico_payment_id,
        conversation_id, confirm_url, form_fields, sandbox_hint,
        expires_at, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      session.id,
      session.paymentId,
      session.patientId,
      session.meetingId,
      session.iyzicoPaymentId,
      session.conversationId,
      session.confirmUrl,
      session.formFields,
      session.sandboxHint,
      session.expiresAt,
      session.createdAt,
    );

    return this.findById(session.id);
  }

  findById(id) {
    const row = db
      .prepare('SELECT * FROM payment_threeds_sessions WHERE id = ?')
      .get(id);

    return row ? this.mapRow(row) : null;
  }

  deleteById(id) {
    db.prepare('DELETE FROM payment_threeds_sessions WHERE id = ?').run(id);
  }

  mapRow(row) {
    return {
      id: row.id,
      paymentId: row.payment_id,
      patientId: row.patient_id,
      meetingId: row.meeting_id,
      iyzicoPaymentId: row.iyzico_payment_id,
      conversationId: row.conversation_id,
      confirmUrl: row.confirm_url,
      formFields: JSON.parse(row.form_fields),
      sandboxHint: row.sandbox_hint,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    };
  }
}

module.exports = new PaymentThreeDSSessionModel();
