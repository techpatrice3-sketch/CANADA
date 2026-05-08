const socketIo = require('socket.io');
const socketHandlers = require('../socket/chatHandlers');

const initializeSocket = (server) => {
  const io = socketIo(server, {
    cors: {
      origin: process.env.SOCKET_IO_CORS_ORIGIN || 'http://localhost:4200',
      methods: ['GET', 'POST'],
      credentials: true
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5
  });

  socketHandlers(io);
  return io;
};

module.exports = { initializeSocket };
