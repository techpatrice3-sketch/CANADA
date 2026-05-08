const express = require('express');
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');
const morgan = require('morgan');
const WebSocket = require('ws');
const sequelize = require('./config/database');
const Product = require('./models/Product'); // Import Product model
const models = require('./models');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security & middleware
app.disable('x-powered-by');
const allowedOrigins = [process.env.FRONTEND_URL || 'http://localhost:4200'];
app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], credentials: true }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  next();
});

function sanitize(value) {
  if (typeof value === 'string') {
    return value.replace(/[<>"'`;()]/g, '');
  }
  if (Array.isArray(value)) {
    return value.map(sanitize);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.keys(value).reduce((clean, key) => {
      clean[key] = sanitize(value[key]);
      return clean;
    }, {});
  }
  return value;
}

app.use((req, res, next) => {
  if (req.body) {
    req.body = sanitize(req.body);
  }
  next();
});
app.use(morgan('dev'));
app.use(bodyParser.json({ limit: '100mb' }));
app.use(bodyParser.urlencoded({ limit: '100mb', extended: true }));

// Routes
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const statsRoutes = require('./routes/statsRoutes');
const orderRoutes = require('./routes/orderRoutes');
const repairRoutes = require('./routes/repairRoutes');
const installationRoutes = require('./routes/installationRoutes');
const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');
const financeRoutes = require('./routes/financeRoutes');
const userRoutes = require('./routes/userRoutes');
const contactRoutes = require('./routes/contactRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const messagingRoutes = require('./routes/messagingRoutes');
const productReviewsRoutes = require('./routes/productReviews');

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/repairs', repairRoutes);
app.use('/api/installations', installationRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/users', userRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/messages', messagingRoutes);
app.use('/api/reviews', productReviewsRoutes);
app.use('/api/contact', contactRoutes);

// Servir les fichiers statiques du dossier public
app.use('/public', express.static(path.join(__dirname, 'public')));

// Basic Route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the Solar Tech Solutions ERP API' });
});

// Database Sync and Server Start
// sequelize.sync({ alter: false }) // Disabled due to existing data conflicts
//   .then(() => {
//     console.log('Database synced successfully.');
    const server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

    // Initialize WebSocket server
    const wss = new WebSocket.Server({ server });

    // Store connected clients
    const clients = new Map();

    wss.on('connection', (ws, req) => {
      console.log('New WebSocket connection established');

      let customerId = null;

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());

          switch (message.type) {
            case 'auth':
              customerId = message.customerId;
              clients.set(customerId, ws);
              console.log(`Customer ${customerId} authenticated via WebSocket`);
              break;

            case 'send_message':
              handleSendMessage(message.message, customerId);
              break;

            case 'join_conversation':
              // Track which conversation the client is viewing
              ws.conversationId = message.conversationId;
              break;

            case 'leave_conversation':
              ws.conversationId = null;
              break;

            case 'typing':
              handleTypingIndicator(message, customerId);
              break;

            default:
              console.log('Unknown message type:', message.type);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        if (customerId) {
          clients.delete(customerId);
          console.log(`Customer ${customerId} disconnected`);
        }
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
    });

    // Function to handle sending messages
    function handleSendMessage(messageData, senderId) {
      // Save message to database (you'll need to implement this)
      // For now, we'll broadcast to all connected clients in the same conversation

      const message = {
        id: 'ws-' + Date.now(),
        ...messageData,
        senderId,
        createdAt: new Date()
      };

      // Broadcast to all clients in the same conversation
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN && client.conversationId === messageData.conversationId) {
          client.send(JSON.stringify({
            type: 'new_message',
            message
          }));
        }
      });
    }

    // Function to handle typing indicators
    function handleTypingIndicator(data, senderId) {
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN &&
            client.conversationId === data.conversationId &&
            client !== ws) { // Don't send to sender
          client.send(JSON.stringify({
            type: 'typing',
            conversationId: data.conversationId,
            userId: senderId,
            isTyping: data.isTyping
          }));
        }
      });
    }

    // Function to send notification to specific customer
    global.sendWebSocketNotification = (customerId, notification) => {
      const client = clients.get(customerId);
      if (client && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({
          type: 'notification',
          notification
        }));
      }
    };

    // Broadcast a notification to all connected clients
    global.broadcastNotification = (notification) => {
      clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'notification',
            notification
          }));
        }
      });
    };

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Erreur : Le port ${PORT} est déjà utilisé par un autre programme.`);
      } else {
        console.error('Erreur lors du démarrage du serveur:', error);
      }
      process.exit(1);
    });
//   })
//   .catch(err => {
//     console.error('Error syncing database:', err);
//   });

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

module.exports = app;
