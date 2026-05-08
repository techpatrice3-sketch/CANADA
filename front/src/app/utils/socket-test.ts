import { io } from 'socket.io-client';

// Test Socket Connection
export function testSocketConnection() {
  const socket = io('http://localhost:3001', {
    query: {
      userId: '1',
      userRole: 'client'
    }
  });

  socket.on('connect', () => {
    console.log('✅ Connected to server');
    console.log('Socket ID:', socket.id);
  });

  socket.on('disconnect', () => {
    console.log('❌ Disconnected from server');
  });

  socket.on('error', (error) => {
    console.error('❌ Socket error:', error);
  });

  // Test joining a conversation
  socket.emit('join-conversation', 1);
  
  // Test sending a message
  socket.emit('send-message', {
    conversationId: 1,
    message: 'Hello from test!'
  });

  // Listen for messages
  socket.on('receive-message', (msg) => {
    console.log('📨 Message received:', msg);
  });

  // Listen for typing
  socket.on('user-typing', (data) => {
    console.log('⌨️ User typing:', data);
  });

  return socket;
}

// Run in browser console:
// import { testSocketConnection } from './socket-test';
// testSocketConnection();
