# 🏥 Hospital Queue Management System

A secure, scalable Smart Hospital Queue Management System built with Node.js, Express, MongoDB, and Socket.io for real-time updates.

## 📋 Table of Contents
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Server](#running-the-server)
- [API Documentation](#api-documentation)
- [Socket.io Events](#socketio-events)
- [Security Best Practices](#security-best-practices)
- [Error Handling](#error-handling)

---

## ✨ Features

### Authentication System
- ✅ User Registration (with email validation)
- ✅ User Login with JWT tokens
- ✅ Role-based access control (Admin, Doctor, Receptionist)
- ✅ Secure password hashing with bcrypt
- ✅ JWT token expiration (1 hour default)
- ✅ Last login tracking

### Patient Management
- ✅ Patient registration system
- ✅ Unique patient ID generation
- ✅ Symptom tracking
- ✅ Vital signs recording
- ✅ Medical history tracking
- ✅ Allergy management

### Queue Management
- ✅ Priority-based queue sorting
- ✅ Triage system (Emergency > Urgent > Normal > Low)
- ✅ Real-time queue updates via Socket.io
- ✅ Token number generation
- ✅ Queue status tracking (waiting, in-progress, completed, no-show)
- ✅ Wait time estimation

### Real-Time Updates
- ✅ Socket.io integration for live queue updates
- ✅ Patient called notifications
- ✅ Consultation completion alerts
- ✅ User connection/disconnection tracking
- ✅ Message broadcasting

---

## 🛠 Tech Stack

- **Backend**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Real-time Communication**: Socket.io
- **Security**: Helmet, CORS, Input Validation
- **Environment**: Dotenv

---

## 📁 Project Structure

```
hospital-management-system/
├── models/
│   ├── User.js           # User schema with authentication
│   ├── Patient.js        # Patient information schema
│   └── Queue.js          # Queue management schema
│
├── controllers/
│   └── authController.js # Authentication logic (register, login)
│
├── routes/
│   ├── authRoutes.js     # Public and protected auth routes
│   └── protectedRoutes.js # Example role-based protected routes
│
├── middleware/
│   ├── authMiddleware.js  # JWT verification middleware
│   └── roleMiddleware.js  # Role-based access control
│
├── services/
│   └── triageService.js  # Priority assignment logic
│
├── config/
│   └── database.js       # MongoDB connection configuration
│
├── utils/
│   └── errorHandler.js   # Error handling utilities
│
├── app.js               # Express app configuration
├── server.js            # Server initialization with Socket.io
├── package.json         # Dependencies
├── .env                 # Environment variables
└── README.md           # This file
```

---

## 🚀 Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Step 1: Clone Repository
```bash
cd hospital-management-system
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Configure Environment Variables
Create or update `.env` file with your configuration:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/hospital-queue
MONGODB_USER=
MONGODB_PASSWORD=

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=1h

# Application Configuration
APP_NAME=Hospital Queue Management System
CORS_ORIGIN=http://localhost:3000
```

---

## ⚙️ Configuration

### MongoDB Setup

#### Local MongoDB
Ensure MongoDB is running:
```bash
mongod
```

#### MongoDB Atlas (Cloud)
Update `MONGODB_URI` in `.env`:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/hospital-queue
```

### JWT Secret
⚠️ **IMPORTANT**: Change `JWT_SECRET` to a strong, random string in production:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 🏃 Running the Server

### Development Mode (with auto-reload)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

### Expected Output
```
╔════════════════════════════════════════════════════════════════╗
║     Hospital Queue Management System - Server Started         ║
╠════════════════════════════════════════════════════════════════╣
║ 🏥 Server Running on: http://localhost:3000
║ 🌍 Environment: development
║ 📍 API Docs: http://localhost:3000/api
║ 🏥 Health Check: http://localhost:3000/api/health
║ 🔌 WebSocket: Connected via Socket.io
╚════════════════════════════════════════════════════════════════╝
```

---

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication Endpoints

#### 1. Register User
```http
POST /auth/register
Content-Type: application/json

{
  "name": "Dr. John Doe",
  "email": "john@hospital.com",
  "password": "SecurePassword123",
  "role": "Doctor"
}
```

**Response (201 Created)**
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Dr. John Doe",
    "email": "john@hospital.com",
    "role": "Doctor"
  }
}
```

#### 2. Login User
```http
POST /auth/login
Content-Type: application/json

{
  "email": "john@hospital.com",
  "password": "SecurePassword123"
}
```

**Response (200 OK)**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Dr. John Doe",
    "email": "john@hospital.com",
    "role": "Doctor"
  }
}
```

#### 3. Get Current User
```http
GET /auth/me
Authorization: Bearer <JWT_TOKEN>
```

**Response (200 OK)**
```json
{
  "success": true,
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Dr. John Doe",
    "email": "john@hospital.com",
    "role": "Doctor",
    "isActive": true,
    "lastLogin": "2024-01-15T10:30:00Z",
    "createdAt": "2024-01-10T08:00:00Z"
  }
}
```

#### 4. Logout User
```http
POST /auth/logout
Authorization: Bearer <JWT_TOKEN>
```

**Response (200 OK)**
```json
{
  "success": true,
  "message": "Logged out successfully. Please delete the token from your client."
}
```

### Protected Routes (Role-Based)

#### Admin Only
```http
GET /admin/dashboard
Authorization: Bearer <JWT_TOKEN>
```

Returns: Admin dashboard data

#### Doctor Only
```http
GET /doctor/queue
Authorization: Bearer <JWT_TOKEN>
```

Returns: Patient queue for the department

#### Receptionist Only
```http
POST /receptionist/register-patient
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "name": "Patient Name",
  "phoneNumber": "123-456-7890",
  "dateOfBirth": "1990-01-15",
  "gender": "Male",
  "symptoms": ["fever", "cough"]
}
```

### Public Endpoints

#### Health Check
```http
GET /api/health
```

**Response (200 OK)**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-15T10:30:00Z",
  "environment": "development"
}
```

#### API Documentation
```http
GET /api
```

Returns complete API documentation and available endpoints.

---

## 🔌 Socket.io Events

### Client → Server Events

#### 1. User Joined
```javascript
socket.emit('userJoined', userId);
```

#### 2. Queue Updated
```javascript
socket.emit('queueUpdated', {
  patientId: "PAT234001",
  department: "Cardiology",
  priority: "Emergency",
  tokenNumber: 15
});
```

#### 3. Patient Called
```javascript
socket.emit('patientCalled', {
  patientId: "PAT234001",
  doctor: "Dr. Smith",
  department: "Cardiology"
});
```

#### 4. Consultation Completed
```javascript
socket.emit('consultationCompleted', {
  patientId: "PAT234001",
  duration: 20,
  notes: "Patient stable, prescribed medications"
});
```

#### 5. Send Message
```javascript
socket.emit('sendMessage', {
  message: "Queue updated successfully"
});
```

### Server → Client Events (Broadcast)

#### 1. Queue Update
```javascript
socket.on('queueUpdate', (data) => {
  console.log('Queue updated:', data);
});
```

#### 2. Patient Called Notification
```javascript
socket.on('patientCalledNotification', (data) => {
  console.log('Patient called:', data);
});
```

#### 3. Consultation Completed
```javascript
socket.on('consultationCompletedNotification', (data) => {
  console.log('Consultation completed:', data);
});
```

#### 4. User Connected
```javascript
socket.on('userConnected', (data) => {
  console.log('Active users:', data.activeUsers);
});
```

#### 5. User Disconnected
```javascript
socket.on('userDisconnected', (data) => {
  console.log('Active users:', data.activeUsers);
});
```

---

## 🔐 Security Best Practices

### 1. Password Security
- ✅ Passwords hashed with bcrypt (10 salt rounds)
- ✅ Passwords never stored in plain text
- ✅ Passwords excluded from query responses (`select: false`)

### 2. JWT Security
- ✅ Tokens generated with secret key from environment variables
- ✅ Token expiration set to 1 hour
- ✅ Tokens verified for every protected route
- ✅ Tokens extracted from Authorization header

### 3. Input Validation
- ✅ Email format validation
- ✅ Password minimum length validation (6 characters)
- ✅ Name length validation
- ✅ Role enum validation

### 4. Route Protection
- ✅ Authentication middleware on all protected routes
- ✅ Role-based middleware for specific routes
- ✅ Centralized error handling
- ✅ Async error wrapper for safety

### 5. HTTP Security
- ✅ Helmet.js headers security
- ✅ CORS configuration
- ✅ Content-Type validation
- ✅ Request size limits

### 6. Data Protection
- ✅ No sensitive data in logs
- ✅ Error messages don't expose system details
- ✅ Database credentials in environment variables
- ✅ Never expose internal IDs in responses

---

## ⚠️ Error Handling

### Centralized Error Handler
All errors are caught and formatted consistently:

```javascript
try {
  // Your async code
} catch (error) {
  next(new ErrorHandler(error.message, statusCode));
}
```

### Common Error Responses

#### 400 - Bad Request
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": ["Email already exists"]
}
```

#### 401 - Unauthorized
```json
{
  "success": false,
  "message": "Invalid token. Please provide a valid JWT token."
}
```

#### 403 - Forbidden
```json
{
  "success": false,
  "message": "Access denied. You need one of these roles: Admin"
}
```

#### 404 - Not Found
```json
{
  "success": false,
  "message": "Route not found: POST /api/invalid-route"
}
```

#### 500 - Server Error
```json
{
  "success": false,
  "message": "Internal Server Error"
}
```

---

## 🧪 Testing with cURL or Postman

### Test Registration
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Test User",
    "email": "test@hospital.com",
    "password": "TestPassword123",
    "role": "Doctor"
  }'
```

### Test Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@hospital.com",
    "password": "TestPassword123"
  }'
```

### Test Protected Route
```bash
curl -X GET http://localhost:3000/api/protected/profile \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

### Test Role-Based Access
```bash
curl -X GET http://localhost:3000/api/doctor/queue \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

---

## 🚀 Deployment

### Production Checklist
- [ ] Change `JWT_SECRET` to a strong random string
- [ ] Set `NODE_ENV=production`
- [ ] Configure MongoDB Atlas or remove localhost MongoDB dependency
- [ ] Update `CORS_ORIGIN` to your frontend URL
- [ ] Enable HTTPS
- [ ] Set up environment variables on hosting platform
- [ ] Configure database backups
- [ ] Set up monitoring and logging
- [ ] Enable rate limiting for API endpoints
- [ ] Test all endpoints before deployment

---

## 📝 Notes

- JWT tokens expire after 1 hour. Users must login again after expiration.
- Password reset functionality can be added later.
- Email verification for registration can be implemented.
- Two-factor authentication can be added for enhanced security.
- Patient assignment to doctors can be implemented using the `assignedDoctor` field in Queue model.

---

## 👨‍💻 Author

Built as a comprehensive backend solution for Hospital Queue Management Systems.

---

## 📜 License

ISC License

---

**Happy Coding! 🚀**
