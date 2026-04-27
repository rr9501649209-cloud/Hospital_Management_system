const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Routes import
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const protectedRoutes = require('./routes/protectedRoutes');
const patientRoutes = require('./routes/patientRoutes');
const queueRoutes = require('./routes/queueRoutes');

// Initialize Express app
const app = express();

/**
 * ================================
 * Global Middleware Setup
 * ================================
 */

// Security middleware
app.use(helmet()); // Set security HTTP headers

const defaultOrigins = ['http://localhost:5173'];
const allowedOrigins = (
  process.env.CORS_ORIGIN ||
  process.env.CORS_ORIGINS ||
  defaultOrigins.join(',')
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// CORS middleware
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parser middleware
app.use(express.json({ limit: '10mb' })); // Parse JSON requests
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // Parse URL-encoded requests

/**
 * ================================
 * Request Logging Middleware
 * ================================
 */
app.use((req, res, next) => {
  const startedAt = Date.now();
  const timestamp = new Date().toISOString();
  const sanitize = (payload) => {
    if (!payload || typeof payload !== 'object') return payload;
    const cloned = { ...payload };
    if (cloned.password) cloned.password = '***';
    if (cloned.confirmPassword) cloned.confirmPassword = '***';
    return cloned;
  };

  const body =
    req.method === 'GET' || req.method === 'DELETE'
      ? undefined
      : JSON.stringify(sanitize(req.body || {}));

  console.log(
    `[${timestamp}] ${req.method} ${req.originalUrl}${
      body ? ` body=${body}` : ''
    }`
  );

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${
        res.statusCode
      } (${durationMs}ms)`
    );
  });

  next();
});

/**
 * ================================
 * Routes
 * ================================
 */

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API documentation route
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Hospital Queue Management System API',
    version: '1.0.0',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        getCurrentUser: 'GET /api/auth/me',
        logout: 'POST /api/auth/logout',
      },
      doctor: {
        register: 'POST /api/doctor/register',
        queue: 'GET /api/doctor/queue',
        callNext: 'POST /api/doctor/call-next',
        complete: 'POST /api/doctor/complete',
        remove: 'POST /api/doctor/remove',
      },
      protected: {
        adminDashboard: 'GET /api/admin/dashboard (Admin only)',
        registerPatient: 'POST /api/receptionist/register-patient (Receptionist only)',
        userProfile: 'GET /api/protected/profile (All authenticated)',
        healthCheck: 'GET /api/protected/health (All authenticated)',
      },
    },
    documentation: {
      registerEndpoint: {
        method: 'POST',
        path: '/api/auth/register',
        description: 'Register a new user',
        body: {
          name: 'string (required)',
          email: 'string (required, unique)',
          password: 'string (required, min 6 chars)',
          role: 'Admin | Doctor | Receptionist (optional, defaults to Receptionist)',
          department: 'string (required when role is Doctor)',
        },
      },
      loginEndpoint: {
        method: 'POST',
        path: '/api/auth/login',
        description: 'Login and receive JWT token',
        body: {
          email: 'string (required)',
          password: 'string (required)',
        },
      },
      protectedEndpoints: {
        description: 'Include JWT token in Authorization header',
        example: 'Authorization: Bearer <your_jwt_token>',
      },
    },
  });
});

// Mount auth routes
app.use('/api/auth', authRoutes);

// Mount doctor routes
app.use('/api/doctor', doctorRoutes);

// Mount protected routes
app.use('/api', protectedRoutes);

// Mount patient routes
app.use('/api/patient', patientRoutes);

// Mount queue routes
app.use('/api/queue', queueRoutes);

// Frontend static files (serve React app if built)
const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

/**
 * ================================
 * 404 Handler
 * ================================
 */
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    availableEndpoints: 'GET /api for full documentation',
  });
});

/**
 * ================================
 * Global Error Handler
 * ================================
 * This middleware must be the last one to catch all errors
 */
app.use((error, req, res, next) => {
  console.error('Error:', {
    message: error.message,
    status: error.statusCode || 500,
    path: req.path,
    method: req.method,
  });

  // Mongoose validation error
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: Object.values(error.errors).map((err) => err.message),
    });
  }

  // Mongoose duplicate key error
  if (error.code === 11000) {
    const field = Object.keys(error.keyValue)[0];
    return res.status(400).json({
      success: false,
      message: `${field} already exists`,
    });
  }

  // JWT errors are handled in middleware
  // Default error response
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Internal Server Error',
    ...(error.details ? { details: error.details } : {}),
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  });
});

module.exports = app;
