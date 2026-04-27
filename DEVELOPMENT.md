# 💻 Hospital Queue Management System - Development Guide

Guidelines and best practices for extending and maintaining the hospital queue management system.

## 📋 Table of Contents
- [Architecture Overview](#architecture-overview)
- [Coding Standards](#coding-standards)
- [Adding New Features](#adding-new-features)
- [Database Optimization](#database-optimization)
- [Error Handling](#error-handling)
- [Testing](#testing)
- [Performance Tips](#performance-tips)
- [Security Checklist](#security-checklist)

---

## 🏗 Architecture Overview

### MVC Pattern

```
Request → Routes → Controller → Service/Model → Database
                         ↓
                      Response
```

**Routes** (`routes/`)
- Define API endpoints
- Handle HTTP methods (GET, POST, PUT, DELETE)
- Apply middleware (auth, role-based access)

**Controllers** (`controllers/`)
- Business logic
- Validation
- Call services/models
- Return responses

**Models** (`models/`)
- Database schema definition
- Data validation rules
- Database methods

**Services** (`services/`)
- Reusable business logic
- Complex operations
- Utility functions

**Middleware** (`middleware/`)
- Authentication verification
- Role-based authorization
- Custom request processing

---

## 📝 Coding Standards

### 1. Naming Conventions

**Files:**
- Controllers: `nameController.js` (e.g., `authController.js`)
- Models: PascalCase (e.g., `User.js`)
- Routes: `nameRoutes.js` (e.g., `authRoutes.js`)
- Services: `nameService.js` (e.g., `triageService.js`)

**Functions:**
- camelCase (e.g., `registerPatient`, `callNextPatient`)
- Async functions: must use `async` keyword
- Private functions: prefix with `_` (e.g., `_validateInput`)

**Variables:**
- camelCase
- Boolean variables: prefix with `is`, `has`, `should` (e.g., `isActive`, `hasError`)
- Constants: UPPER_SNAKE_CASE (e.g., `MAX_QUEUE_SIZE`)

### 2. Comments and Documentation

Every function should have a JSDoc comment:

```javascript
/**
 * Brief description of what the function does
 * @param {type} paramName - Description of parameter
 * @returns {type} - Description of return value
 */
const functionName = (paramName) => {
  // Implementation
};
```

Example:
```javascript
/**
 * Register a new patient in the system
 * @param {object} patientData - Patient information
 * @returns {object} - Created patient record
 */
const registerPatient = async (patientData) => {
  // Implementation
};
```

### 3. Error Handling

Always use try-catch with asyncHandler:

```javascript
const myFunction = asyncHandler(async (req, res, next) => {
  try {
    // Your code
  } catch (error) {
    next(new ErrorHandler(error.message, 500));
  }
});
```

### 4. Code Organization

Keep functions under 50 lines when possible. If longer:
- Extract into separate smaller functions
- Move complex logic to services

### 5. Response Format

Always use consistent response format:

**Success:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error description"
}
```

---

## ✨ Adding New Features

### Example: Add New Appointment Model

#### Step 1: Create Model (`models/Appointment.js`)
```javascript
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'cancelled'],
      default: 'scheduled',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
```

#### Step 2: Create Controller (`controllers/appointmentController.js`)
```javascript
const Appointment = require('../models/Appointment');
const { ErrorHandler, asyncHandler } = require('../utils/errorHandler');

const createAppointment = asyncHandler(async (req, res, next) => {
  const { patientId, doctorId, date } = req.body;

  if (!patientId || !doctorId || !date) {
    return next(new ErrorHandler('Missing required fields', 400));
  }

  const appointment = await Appointment.create({
    patientId,
    doctorId,
    date,
  });

  res.status(201).json({
    success: true,
    message: 'Appointment created',
    appointment,
  });
});

module.exports = { createAppointment };
```

#### Step 3: Create Routes (`routes/appointmentRoutes.js`)
```javascript
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const { createAppointment } = require('../controllers/appointmentController');

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  authorize('Receptionist', 'Admin'),
  createAppointment
);

module.exports = router;
```

#### Step 4: Mount Routes in `app.js`
```javascript
const appointmentRoutes = require('./routes/appointmentRoutes');

// After other route mounts
app.use('/api/appointment', appointmentRoutes);
```

---

## 🗄 Database Optimization

### Indexing

Add indexes for frequently queried fields:

```javascript
// In Model file
userSchema.index({ email: 1 }); // Unique
patientSchema.index({ patientId: 1 });
queueSchema.index({ department: 1, priority: 1, arrivedAt: 1 });
```

### Query Optimization

**Before (Inefficient):**
```javascript
const patients = await Patient.find();
patients.forEach(p => {
  // Process each patient
});
```

**After (Efficient):**
```javascript
const patients = await Patient.find()
  .select('name email phoneNumber') // Only needed fields
  .lean(); // Don't create Mongoose documents

patients.forEach(p => {
  // Process
});
```

### Pagination

Implement pagination for large datasets:

```javascript
const getPatients = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 10;
  const skip = (page - 1) * limit;

  const patients = await Patient.find()
    .skip(skip)
    .limit(limit);

  const total = await Patient.countDocuments();

  res.status(200).json({
    success: true,
    count: patients.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    patients,
  });
});
```

---

## ⚠️ Error Handling

### Common Error Scenarios

**Validation Error:**
```javascript
if (!email || !password) {
  return next(new ErrorHandler('Email and password required', 400));
}
```

**Not Found:**
```javascript
const user = await User.findById(id);
if (!user) {
  return next(new ErrorHandler('User not found', 404));
}
```

**Unauthorized:**
```javascript
if (user.role !== 'Doctor') {
  return next(new ErrorHandler('Unauthorized access', 403));
}
```

**Conflict (Duplicate):**
```javascript
const existingEmail = await User.findOne({ email });
if (existingEmail) {
  return next(new ErrorHandler('Email already exists', 409));
}
```

---

## 🧪 Testing Best Practices

### Unit Test Example
```javascript
// test/auth.test.js
const request = require('supertest');
const app = require('../app');

describe('Auth Tests', () => {
  it('Should register user successfully', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'Test123',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
  });
});
```

### Test Strategy
1. Test happy path (correct inputs)
2. Test error cases (missing fields, invalid data)
3. Test edge cases (empty strings, very long strings)
4. Test authorization (wrong role, missing token)

---

## ⚡ Performance Tips

### 1. Use Lean Queries
```javascript
// When you don't need Mongoose methods
const users = await User.find().lean();
```

### 2. Aggregation Pipeline
```javascript
const stats = await Queue.aggregate([
  {
    $group: {
      _id: '$department',
      count: { $sum: 1 },
      avgWaitTime: { $avg: '$estimatedWaitTime' },
    },
  },
]);
```

### 3. Caching
```javascript
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 }); // 10 minutes

const getCachedUserData = async (userId) => {
  const cached = cache.get(userId);
  if (cached) return cached;

  const user = await User.findById(userId);
  cache.set(userId, user);
  return user;
};
```

### 4. Batch Operations
```javascript
// Instead of multiple inserts
const patients = [/* array of patients */];
const inserted = await Patient.insertMany(patients);
```

### 5. Projection
```javascript
// Only get needed fields
const doctors = await User.find({ role: 'Doctor' })
  .select('name email specialization');
```

---

## 🔒 Security Checklist

### Before Deployment

- [ ] Change `JWT_SECRET` to strong random string
- [ ] Enable HTTPS/TLS
- [ ] Set `NODE_ENV=production`
- [ ] Validate all input with express-validator
- [ ] Implement rate limiting
- [ ] Add request size limits
- [ ] Configure CORS properly (not `*`)
- [ ] Use environment variables for secrets
- [ ] Enable MongoDB authentication
- [ ] Set up database backups
- [ ] Enable logging and monitoring
- [ ] Use helmet.js headers (already included)
- [ ] Implement CSRF protection for forms
- [ ] Use secure cookies (httpOnly, secure)
- [ ] Implement refresh tokens
- [ ] Add password reset functionality
- [ ] Enable 2FA for sensitive operations
- [ ] Implement audit logging
- [ ] Regular security updates

### Security Example: Input Validation

```javascript
const { body, validationResult } = require('express-validator');

const validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name required')
    .isLength({ min: 3 }).withMessage('Name too short'),
  body('email')
    .isEmail().withMessage('Invalid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Password too weak')
    .matches(/[A-Z]/).withMessage('Uppercase required')
    .matches(/[0-9]/).withMessage('Number required'),
];

const register = [
  ...validateRegister,
  asyncHandler(async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    // Proceed with registration
  }),
];
```

---

## 🚀 Deployment Checklist

### Before Going Live

1. **Database**
   - [ ] MongoDB Atlas backup configured
   - [ ] Connection pooling enabled
   - [ ] Indexes created

2. **Environment**
   - [ ] All environment variables set
   - [ ] `.env` file excluded from git
   - [ ] Secrets not in code

3. **Code**
   - [ ] All tests passing
   - [ ] No console.log in production
   - [ ] Error handling complete
   - [ ] No hardcoded values

4. **Security**
   - [ ] HTTPS enabled
   - [ ] CORS properly configured
   - [ ] Rate limiting enabled
   - [ ] Input validation complete

5. **Monitoring**
   - [ ] Error tracking (Sentry)
   - [ ] Performance monitoring
   - [ ] Logging configured
   - [ ] Uptime monitoring

---

## 📚 References

- [Express.js Documentation](https://expressjs.com/)
- [Mongoose ODM](https://mongoosejs.com/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc7519)
- [OWASP Security Guidelines](https://owasp.org/)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

---

**Happy Coding! 🚀**
