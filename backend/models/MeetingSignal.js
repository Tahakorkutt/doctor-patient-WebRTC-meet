const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class MeetingSignalModel {
  create({ meetingId, senderId, signalType, payload }) {
    const signal = {
      id: uuidv4(),
      meetingId,
      senderId,
      signalType,
      payload: JSON.stringify(payload),
      createdAt: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO meeting_signals (
        id, meeting_id, sender_id, signal_type, payload, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      signal.id,
      signal.meetingId,
      signal.senderId,
      signal.signalType,
      signal.payload,
      signal.createdAt,
    );

    return {
      ...signal,
      payload,
    };
  }

  findByMeeting(meetingId, since, excludeSenderId) {
    const params = [meetingId];
    let query = 'SELECT * FROM meeting_signals WHERE meeting_id = ?';

    if (excludeSenderId) {
      query += ' AND sender_id != ?';
      params.push(excludeSenderId);
    }

    if (since) {
      query += ' AND created_at > ?';
      params.push(since);
    }

    query += ' ORDER BY created_at ASC';

    const rows = db.prepare(query).all(...params);

    return rows.map((row) => ({
      id: row.id,
      meetingId: row.meeting_id,
      senderId: row.sender_id,
      signalType: row.signal_type,
      payload: JSON.parse(row.payload),
      createdAt: row.created_at,
    }));
  }

  deleteByMeetingId(meetingId) {
    db.prepare('DELETE FROM meeting_signals WHERE meeting_id = ?').run(meetingId);
  }

  deleteByMeetingAndSender(meetingId, senderId) {
    db.prepare(
      'DELETE FROM meeting_signals WHERE meeting_id = ? AND sender_id = ?',
    ).run(meetingId, senderId);
  }
}

module.exports = new MeetingSignalModel();
