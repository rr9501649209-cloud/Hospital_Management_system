const http = require('http');
const socketIO = require('socket.io');
require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/database');
const {
  setSocketServer,
  processExpiredQueueEntries,
} = require('./controllers/queueController');

// Get environment variables
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const allowedOrigins = (
  process.env.CORS_ORIGIN ||
  process.env.CORS_ORIGINS ||
  'http://localhost:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io for real-time updates
const io = socketIO(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});
app.set('io', io);
setSocketServer(io);

/**
 * ================================
 * Socket.io Event Handlers
 * ================================
 */

// Track connected users
const connectedUsers = {};

io.on('connection', (socket) => {
  console.log(`New client connected: ${socket.id}`);

  // User joins with their user ID
  socket.on('userJoined', (userId) => {
    connectedUsers[socket.id] = userId;
    console.log(`User ${userId} joined with socket ${socket.id}`);

    // Notify all connected clients
    io.emit('userConnected', {
      message: `User ${userId} is now online`,
      activeUsers: Object.keys(connectedUsers).length,
    });
  });

  socket.on('joinDepartment', (department) => {
    if (!department) return;
    socket.join(`department:${department}`);
    console.log(`Socket ${socket.id} joined department room: ${department}`);
  });

  socket.on('joinPatient', (patientId) => {
    if (!patientId) return;
    socket.join(`patient:${patientId}`);
    console.log(`Socket ${socket.id} joined patient room: ${patientId}`);
  });

  // Queue update event
  socket.on('queueUpdated', (queueData) => {
    console.log('Queue updated:', queueData);

    // Broadcast queue update to all connected clients
    io.emit('queueUpdate', {
      success: true,
      data: queueData,
      timestamp: new Date(),
    });
  });

  // Patient called event
  socket.on('patientCalled', (patientData) => {
    console.log('Patient called:', patientData);

    // Broadcast patient called event
    io.emit('patientCalledNotification', {
      success: true,
      message: 'Patient called for consultation',
      data: patientData,
      timestamp: new Date(),
    });
  });

  // Consultation completed event
  socket.on('consultationCompleted', (consultationData) => {
    console.log('Consultation completed:', consultationData);

    // Broadcast consultation completion
    io.emit('consultationCompletedNotification', {
      success: true,
      message: 'Consultation completed',
      data: consultationData,
      timestamp: new Date(),
    });
  });

  // Send message event
  socket.on('sendMessage', (messageData) => {
    console.log('Message:', messageData);

    // Broadcast message to all connected clients
    io.emit('newMessage', {
      from: connectedUsers[socket.id],
      message: messageData.message,
      timestamp: new Date(),
    });
  });

  // User disconnection
  socket.on('disconnect', () => {
    const userId = connectedUsers[socket.id];
    delete connectedUsers[socket.id];

    console.log(`User ${userId} disconnected`);

    // Notify all connected clients
    io.emit('userDisconnected', {
      message: `User ${userId} has gone offline`,
      activeUsers: Object.keys(connectedUsers).length,
    });
  });

  // Error handler
  socket.on('error', (error) => {
    console.error(`Socket error for ${socket.id}:`, error);
  });
});

/**
 * ================================
 * Server Startup
 * ================================
 */

const startServer = async () => {
  try {
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await connectDB();
    console.log('MongoDB connected successfully');

    // Start listening on port
    server.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════════════════════════════╗
║     Hospital Queue Management System - Server Started         ║
╠════════════════════════════════════════════════════════════════╣
║ 🏥 Server Running on: http://localhost:${PORT}
║ 🌍 Environment: ${NODE_ENV}
║ 📍 API Docs: http://localhost:${PORT}/api
║ 🏥 Health Check: http://localhost:${PORT}/api/health
║ 🔌 WebSocket: Connected via Socket.io
╚════════════════════════════════════════════════════════════════╝
      `);
    });

    setInterval(async () => {
      try {
        await processExpiredQueueEntries();
      } catch (error) {
        console.error('Failed to process expired queue entries:', error.message);
      }
    }, 30000);
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

/**
 * ================================
 * Graceful Shutdown
 * ================================
 */

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start server
startServer();
