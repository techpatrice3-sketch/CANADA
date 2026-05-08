const db = require('../config/database');

class ChatService {
  async createOrGetConversation(clientId, clientEmail) {
    const [conversation] = await db.query(
      'SELECT * FROM conversations WHERE clientId = ? AND status = "open" LIMIT 1',
      [clientId]
    );

    if (conversation && conversation.length > 0) {
      return conversation[0];
    }

    const result = await db.query(
      'INSERT INTO conversations (clientId, clientEmail, status, createdAt, updatedAt) VALUES (?, ?, "open", NOW(), NOW())',
      [clientId, clientEmail]
    );

    return { id: result.insertId, clientId, clientEmail, status: 'open' };
  }

  async getConversation(conversationId) {
    const [result] = await db.query(
      'SELECT * FROM conversations WHERE id = ?',
      [conversationId]
    );
    return result[0] || null;
  }

  async assignAdminToConversation(conversationId, adminId) {
    await db.query(
      'UPDATE conversations SET adminId = ?, updatedAt = NOW() WHERE id = ?',
      [adminId, conversationId]
    );
  }

  async saveMessage(conversationId, senderId, senderRole, message) {
    const result = await db.query(
      'INSERT INTO chat_messages (conversationId, senderId, senderRole, message, createdAt) VALUES (?, ?, ?, ?, NOW())',
      [conversationId, senderId, senderRole, message]
    );

    return {
      id: result.insertId,
      conversationId,
      senderId,
      senderRole,
      message,
      createdAt: new Date()
    };
  }

  async getConversationMessages(conversationId) {
    const [messages] = await db.query(
      'SELECT * FROM chat_messages WHERE conversationId = ? ORDER BY createdAt ASC',
      [conversationId]
    );
    return messages || [];
  }

  async getAllConversations(adminId = null) {
    let query = 'SELECT * FROM conversations WHERE status = "open"';
    let params = [];

    if (adminId) {
      query += ' AND (adminId = ? OR adminId IS NULL)';
      params.push(adminId);
    }

    query += ' ORDER BY updatedAt DESC';

    const [conversations] = await db.query(query, params);
    return conversations || [];
  }

  async markConversationAsRead(conversationId, userId) {
    await db.query(
      'UPDATE chat_messages SET readAt = NOW() WHERE conversationId = ? AND senderId != ? AND readAt IS NULL',
      [conversationId, userId]
    );
  }

  async closeConversation(conversationId) {
    await db.query(
      'UPDATE conversations SET status = "closed", updatedAt = NOW() WHERE id = ?',
      [conversationId]
    );
  }

  async getUnreadCount(userId) {
    const [result] = await db.query(
      `SELECT COUNT(*) as count FROM chat_messages cm
       JOIN conversations c ON cm.conversationId = c.id
       WHERE (c.adminId = ? OR c.clientId = ?) AND cm.senderId != ? AND cm.readAt IS NULL`,
      [userId, userId, userId]
    );
    return result[0]?.count || 0;
  }
}

module.exports = new ChatService();
