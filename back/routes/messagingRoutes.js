const express = require('express');
const router = express.Router();

// Mock data - in production, these should be database models
const conversations = [];
const messages = [];

// Get all conversations for admin or client
router.get('/conversations', (req, res) => {
  try {
    if (req.query.all === 'true') {
      return res.json(conversations);
    }

    return res.status(400).json({ error: 'Missing query parameter: all=true for admin.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all conversations for a customer
router.get('/conversations/:customerId', (req, res) => {
  try {
    const customerConversations = conversations.filter(c => c.customerId === req.params.customerId);
    res.json(customerConversations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get conversation by ID
router.get('/conversations/:conversationId/details', (req, res) => {
  try {
    const conversation = conversations.find(c => c.id === req.params.conversationId);
    if (conversation) {
      res.json(conversation);
    } else {
      res.status(404).json({ error: 'Conversation not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new conversation
router.post('/conversations', (req, res) => {
  try {
    const { customerId, customerName, subject, status = 'open' } = req.body;

    const conversation = {
      id: `conv_${Date.now()}`,
      customerId,
      customerName,
      subject,
      status,
      lastMessage: null,
      unreadCount: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    conversations.push(conversation);
    res.json(conversation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get messages for conversation
router.get('/conversations/:conversationId/messages', (req, res) => {
  try {
    const conversationMessages = messages.filter(m => m.conversationId === req.params.conversationId);
    res.json(conversationMessages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Send message
router.post('/send', (req, res) => {
  try {
    const { conversationId, senderId, senderName, senderRole, content, attachmentUrl } = req.body;

    // Find conversation
    const conversation = conversations.find(c => c.id === conversationId);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const message = {
      id: `msg_${Date.now()}`,
      conversationId,
      senderId,
      senderName,
      senderRole,
      content,
      attachmentUrl,
      readAt: null,
      createdAt: new Date()
    };

    messages.push(message);

    // Update conversation
    conversation.lastMessage = content;
    conversation.updatedAt = new Date();
    
    // Increment unread count if message is from admin/support
    if (senderRole !== 'customer') {
      conversation.unreadCount++;
    }

    res.json(message);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Mark message as read
router.patch('/:messageId/read', (req, res) => {
  try {
    const message = messages.find(m => m.id === req.params.messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    message.readAt = new Date();
    res.json(message);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Close conversation
router.patch('/conversations/:conversationId/close', (req, res) => {
  try {
    const conversation = conversations.find(c => c.id === req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    conversation.status = 'closed';
    conversation.updatedAt = new Date();
    res.json(conversation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete message (soft delete - mark as deleted)
router.delete('/:messageId', (req, res) => {
  try {
    const messageIndex = messages.findIndex(m => m.id === req.params.messageId);
    if (messageIndex === -1) {
      return res.status(404).json({ error: 'Message not found' });
    }

    messages.splice(messageIndex, 1);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
