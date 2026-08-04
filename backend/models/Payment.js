const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class PaymentModel {
  create({ patientId, meetingId, amount, currency, conversationId }) {
    const payment = {
      id: uuidv4(),
      patientId,
      meetingId,
      amount,
      currency: currency || 'TRY',
      status: 'pending',
      conversationId,
      iyzicoToken: null,
      paidAt: null,
      createdAt: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO payments (
        id, patient_id, meeting_id, amount, currency, status,
        conversation_id, iyzico_token, paid_at, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      payment.id,
      payment.patientId,
      payment.meetingId,
      payment.amount,
      payment.currency,
      payment.status,
      payment.conversationId,
      payment.iyzicoToken,
      payment.paidAt,
      payment.createdAt,
    );

    return payment;
  }

  findByPatientAndMeeting(patientId, meetingId) {
    const row = db
      .prepare(
        'SELECT * FROM payments WHERE patient_id = ? AND meeting_id = ?',
      )
      .get(patientId, meetingId);

    return row ? this.mapRow(row) : null;
  }

  findByToken(token) {
    const row = db
      .prepare('SELECT * FROM payments WHERE iyzico_token = ?')
      .get(token);

    return row ? this.mapRow(row) : null;
  }

  updateToken(id, token) {
    db.prepare('UPDATE payments SET iyzico_token = ? WHERE id = ?').run(
      token,
      id,
    );
  }

  updateConversationId(id, conversationId) {
    db.prepare(
      'UPDATE payments SET conversation_id = ?, iyzico_token = NULL WHERE id = ?',
    ).run(conversationId, id);
  }

  markPaid(id) {
    const paidAt = new Date().toISOString();

    db.prepare(`
      UPDATE payments
      SET status = 'paid', paid_at = ?
      WHERE id = ?
    `).run(paidAt, id);

    return this.findById(id);
  }

  findById(id) {
    const row = db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
    return row ? this.mapRow(row) : null;
  }

  findByConversationId(conversationId) {
    const row = db
      .prepare('SELECT * FROM payments WHERE conversation_id = ?')
      .get(conversationId);

    return row ? this.mapRow(row) : null;
  }

  mapRow(row) {
    return {
      id: row.id,
      patientId: row.patient_id,
      meetingId: row.meeting_id,
      amount: row.amount,
      currency: row.currency,
      status: row.status,
      conversationId: row.conversation_id,
      iyzicoToken: row.iyzico_token,
      paidAt: row.paid_at,
      createdAt: row.created_at,
    };
  }
}

module.exports = new PaymentModel();
