const express = require('express');
const router = express.Router();
const ChatService = require('../services/ChatService');
const { authenticate, adminOnly } = require('../utils/auth');

router.post('/conversations/create', authenticate, async (req, res) => {
  try {
    const { email } = req.body;
    const conversation = await ChatService.createOrGetConversation(req.user.id, email);
    res.json(conversation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/conversations/:id', authenticate, async (req, res) => {
  try {
    const conversation = await ChatService.getConversation(req.params.id);
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json(conversation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    await ChatService.markConversationAsRead(req.params.id, req.user.id);
    const messages = await ChatService.getConversationMessages(req.params.id);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/conversations', authenticate, async (req, res) => {
  try {
    const adminId = req.user.role === 'admin' ? req.user.id : null;
    const conversations = await ChatService.getAllConversations(adminId);
    res.json(conversations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/conversations/:id/assign', authenticate, adminOnly, async (req, res) => {
  try {
    await ChatService.assignAdminToConversation(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/conversations/:id/close', authenticate, adminOnly, async (req, res) => {
  try {
    await ChatService.closeConversation(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const count = await ChatService.getUnreadCount(req.user.id);
    res.json({ count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
