const { v4: uuidv4 } = require('uuid');

const db = require('../database/db');

class MeetingMessageModel {
  create({
    meetingId,
    senderId,
    senderRole,
    senderName,
    content,
    fileName = null,
    fileUrl = null,
    fileMime = null,
    fileSize = null,
  }) {
    const message = {
      id: uuidv4(),
      meetingId,
      senderId,
      senderRole,
      senderName,
      content: (content || '').trim(),
      fileName,
      fileUrl,
      fileMime,
      fileSize,
      createdAt: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO meeting_messages (
        id, meeting_id, sender_id, sender_role, sender_name, content,
        file_name, file_url, file_mime, file_size, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      message.id,
      message.meetingId,
      message.senderId,
      message.senderRole,
      message.senderName,
      message.content,
      message.fileName,
      message.fileUrl,
      message.fileMime,
      message.fileSize,
      message.createdAt,
    );

    return message;
  }

  findByMeeting(meetingId, since) {
    let rows;

    if (since) {
      rows = db
        .prepare(`
          SELECT * FROM meeting_messages
          WHERE meeting_id = ? AND created_at > ?
          ORDER BY created_at ASC
        `)
        .all(meetingId, since);
    } else {
      rows = db
        .prepare(`
          SELECT * FROM meeting_messages
          WHERE meeting_id = ?
          ORDER BY created_at ASC
        `)
        .all(meetingId);
    }

    return rows.map((row) => this.mapRow(row));
  }

  mapRow(row) {
    return {
      id: row.id,
      meetingId: row.meeting_id,
      senderId: row.sender_id,
      senderRole: row.sender_role,
      senderName: row.sender_name,
      content: row.content,
      fileName: row.file_name || null,
      fileUrl: row.file_url || null,
      fileMime: row.file_mime || null,
      fileSize: row.file_size ?? null,
      createdAt: row.created_at,
    };
  }
}

module.exports = new MeetingMessageModel();
