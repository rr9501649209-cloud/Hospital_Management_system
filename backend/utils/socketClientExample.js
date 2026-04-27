/**
 * Socket.io Client Example
 * This file demonstrates how to connect to the server and use Socket.io events
 * 
 * Usage: node utils/socketClientExample.js
 * Note: Install socket.io-client first: npm install socket.io-client
 */

// Uncomment the line below to use this example
// const io = require('socket.io-client');

/**
 * Example 1: Basic Connection
 */
const connectExample = () => {
  // const socketUrl = process.env.SOCKET_URL;
  // const socket = io(socketUrl, {
  //   transports: ['websocket'],
  //   reconnection: true,
  //   reconnectionDelay: 1000,
  //   reconnectionDelayMax: 5000,
  //   reconnectionAttempts: 5,
  // });

  // socket.on('connect', () => {
  //   console.log('✓ Connected to server');
  //   socket.emit('userJoined', 'user123');
  // });

  // socket.on('connect_error', (error) => {
  //   console.error('Connection error:', error);
  // });
};

/**
 * Example 2: Queue Updates
 */
const queueUpdateExample = () => {
  // socket.emit('queueUpdated', {
  //   patientId: 'PAT234001',
  //   department: 'Cardiology',
  //   priority: 'Emergency',
  //   tokenNumber: 15,
  //   status: 'waiting',
  //   arrivedAt: new Date(),
  // });

  // socket.on('queueUpdate', (data) => {
  //   console.log('Queue updated:', data);
  // });
};

/**
 * Example 3: Patient Called
 */
const patientCalledExample = () => {
  // socket.emit('patientCalled', {
  //   patientId: 'PAT234001',
  //   patientName: 'John Doe',
  //   doctor: 'Dr. Smith',
  //   department: 'Cardiology',
  //   callTime: new Date(),
  // });

  // socket.on('patientCalledNotification', (data) => {
  //   console.log('📢 Patient called:', data.data.patientName);
  //   console.log('Doctor:', data.data.doctor);
  //   console.log('Please proceed to:', data.data.department);
  // });
};

/**
 * Example 4: Consultation Completion
 */
const consultationCompletedExample = () => {
  // socket.emit('consultationCompleted', {
  //   patientId: 'PAT234001',
  //   doctor: 'Dr. Smith',
  //   duration: 20, // minutes
  //   notes: 'Patient stable, prescribed medications',
  //   completedAt: new Date(),
  // });

  // socket.on('consultationCompletedNotification', (data) => {
  //   console.log('✓ Consultation completed:', data.data.patientId);
  //   console.log('Duration:', data.data.duration, 'minutes');
  // });
};

/**
 * Example 5: User Status Changes
 */
const userStatusExample = () => {
  // socket.on('userConnected', (data) => {
  //   console.log('👤', data.message);
  //   console.log('Active users:', data.activeUsers);
  // });

  // socket.on('userDisconnected', (data) => {
  //   console.log('👤', data.message);
  //   console.log('Active users:', data.activeUsers);
  // });
};

/**
 * Example 6: Messaging
 */
const messagingExample = () => {
  // socket.emit('sendMessage', {
  //   message: 'Queue updated successfully',
  //   sender: 'receptionist_123',
  // });

  // socket.on('newMessage', (data) => {
  //   console.log(`Message from ${data.from}:`, data.message);
  //   console.log('Timestamp:', data.timestamp);
  // });
};

/**
 * Example 7: Disconnect
 */
const disconnectExample = () => {
  // socket.on('disconnect', () => {
  //   console.log('Disconnected from server');
  // });
};

/**
 * Complete Usage Example
 * To use this, uncomment socket.io-client installation and the examples below
 */
const completeExample = () => {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║          Socket.io Client Usage Examples                      ║
╠════════════════════════════════════════════════════════════════╣

1. To use this file, first install socket.io-client:
   npm install socket.io-client

2. Uncomment the examples in this file

3. Run with:
   node utils/socketClientExample.js

Example Usage Pattern:
─────────────────────────────────────────────────────────────────
const io = require('socket.io-client');

const socketUrl = process.env.SOCKET_URL;
const socket = io(socketUrl);

socket.on('connect', () => {
  console.log('Connected!');
  
  // Join as a user
  socket.emit('userJoined', 'doctor_123');
  
  // Listen for queue updates
  socket.on('queueUpdate', (data) => {
    console.log('Queue:', data);
  });
});

// Emit events
socket.emit('queueUpdated', {
  patientId: 'PAT123',
  priority: 'Emergency'
});

socket.on('disconnect', () => {
  console.log('Disconnected');
});
─────────────────────────────────────────────────────────────────

╚════════════════════════════════════════════════════════════════╝
  `);
};

module.exports = {
  connectExample,
  queueUpdateExample,
  patientCalledExample,
  consultationCompletedExample,
  userStatusExample,
  messagingExample,
  disconnectExample,
  completeExample,
};

// Run example
completeExample();
