const ChatService = require('../services/ChatService');

const socketHandlers = (io) => {
  io.on('connection', (socket) => {
    const userId = socket.handshake.query.userId;
    const userRole = socket.handshake.query.userRole;

    socket.join(`user-${userId}`);
    if (userRole === 'admin') {
      socket.join('admin-room');
    }

    socket.on('join-conversation', async (conversationId) => {
      socket.join(`conversation-${conversationId}`);
      
      try {
        const messages = await ChatService.getConversationMessages(conversationId);
        socket.emit('load-messages', messages);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('send-message', async (data) => {
      const { conversationId, message } = data;

      try {
        const savedMessage = await ChatService.saveMessage(
          conversationId,
          userId,
          userRole,
          message
        );

        io.to(`conversation-${conversationId}`).emit('receive-message', savedMessage);

        const conversation = await ChatService.getConversation(conversationId);
        if (userRole === 'client' && conversation.adminId) {
          io.to(`user-${conversation.adminId}`).emit('new-message-notification', {
            conversationId,
            message: message.substring(0, 50)
          });
        } else if (userRole === 'admin') {
          io.to(`user-${conversation.clientId}`).emit('new-message-notification', {
            conversationId,
            message: message.substring(0, 50)
          });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('assign-admin', async (data) => {
      const { conversationId } = data;

      try {
        await ChatService.assignAdminToConversation(conversationId, userId);
        io.to(`conversation-${conversationId}`).emit('admin-assigned', {
          adminId: userId
        });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('typing', (data) => {
      const { conversationId } = data;
      socket.to(`conversation-${conversationId}`).emit('user-typing', {
        userId,
        userRole
      });
    });

    socket.on('stop-typing', (data) => {
      const { conversationId } = data;
      socket.to(`conversation-${conversationId}`).emit('user-stopped-typing', {
        userId
      });
    });

    socket.on('disconnect', () => {
      socket.leave(`user-${userId}`);
    });
  });
};

module.exports = socketHandlers;
