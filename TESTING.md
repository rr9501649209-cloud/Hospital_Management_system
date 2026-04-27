# 🧪 Hospital Queue Management System - Testing Guide

Complete guide to test all APIs with cURL commands, Postman, or any HTTP client.

## 📋 Table of Contents
- [Prerequisites](#prerequisites)
- [Server Health Check](#server-health-check)
- [Authentication Tests](#authentication-tests)
- [Patient Management Tests](#patient-management-tests)
- [Queue Management Tests](#queue-management-tests)
- [Protected Routes Tests](#protected-routes-tests)
- [Socket.io Testing](#socketio-testing)
- [Common Issues](#common-issues)

---

## ✅ Prerequisites

1. Server must be running on `http://localhost:3000`
2. MongoDB must be connected
3. Have cURL installed (or use Postman/Insomnia)

Start server:
```bash
npm run dev
```

---

## 🏥 Server Health Check

### Check if server is running
```bash
curl -X GET http://localhost:3000/api/health
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "environment": "development"
}
```

### Get API Documentation
```bash
curl -X GET http://localhost:3000/api
```

---

## 🔐 Authentication Tests

### 1. Register User (Admin)
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@hospital.com",
    "password": "AdminPass123",
    "role": "Admin"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Admin User",
    "email": "admin@hospital.com",
    "role": "Admin"
  }
}
```

### 2. Register User (Doctor)
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Smith",
    "email": "doctor@hospital.com",
    "password": "DoctorPass123",
    "role": "Doctor"
  }'
```

### 3. Register User (Receptionist)
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sarah Johnson",
    "email": "receptionist@hospital.com",
    "password": "ReceptionPass123",
    "role": "Receptionist"
  }'
```

### 4. Login User
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "doctor@hospital.com",
    "password": "DoctorPass123"
  }'
```

**Save the token from response! You'll need it for other tests.**

Example:
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 5. Get Current User Profile
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

### 6. Logout User
```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

---

## 👥 Patient Management Tests

**Note:** Use receptionist or admin token for these tests.

### 1. Register Patient
```bash
curl -X POST http://localhost:3000/api/patient/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "phoneNumber": "+1-234-567-8900",
    "dateOfBirth": "1990-05-15",
    "gender": "Male",
    "address": "123 Main Street, City",
    "symptoms": ["fever", "cough"],
    "allergies": ["Penicillin"],
    "medicalHistory": ["Hypertension"]
  }'
```

**Save the patient ID from response!**
```json
{
  "success": true,
  "message": "Patient registered successfully",
  "patient": {
    "id": "507f1f77bcf86cd799439012",
    "patientId": "PAT123456700001",
    "name": "John Doe",
    "phoneNumber": "+1-234-567-8900"
  }
}
```

### 2. Add Patient to Queue
```bash
curl -X POST http://localhost:3000/api/patient/add-to-queue \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "patientId": "507f1f77bcf86cd799439012",
    "department": "General",
    "symptoms": ["fever", "cough"],
    "vitals": {
      "temperature": 38.5,
      "heartRate": 95,
      "respiratoryRate": 18,
      "bloodPressure": "120/80"
    }
  }'
```

### 3. Get Patient Details
```bash
curl -X GET http://localhost:3000/api/patient/507f1f77bcf86cd799439012 \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Update Patient Vitals
```bash
curl -X PUT http://localhost:3000/api/patient/507f1f77bcf86cd799439012/vitals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "temperature": 37.5,
    "heartRate": 88,
    "respiratoryRate": 16,
    "bloodPressure": "118/78"
  }'
```

---

## 📋 Queue Management Tests

**Note:** Use doctor or admin token for these tests.

### 1. Get Queue by Department
```bash
curl -X GET "http://localhost:3000/api/queue/department/General?status=waiting" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "count": 3,
  "department": "General",
  "queue": [
    {
      "_id": "507f1f77bcf86cd799439013",
      "patientDetails": {
        "name": "John Doe",
        "phoneNumber": "+1-234-567-8900"
      },
      "tokenNumber": 15,
      "priority": "Normal",
      "status": "waiting",
      "position": 1,
      "estimatedWaitTime": 45
    }
  ]
}
```

### 2. Call Next Patient
```bash
curl -X POST http://localhost:3000/api/queue/call-next \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "department": "General"
  }'
```

### 3. Get Patient Queue Position
```bash
curl -X GET http://localhost:3000/api/queue/position/507f1f77bcf86cd799439013 \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Complete Consultation
```bash
curl -X POST http://localhost:3000/api/queue/complete \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "queueId": "507f1f77bcf86cd799439013",
    "notes": "Patient treated successfully. Prescribed antibiotics."
  }'
```

### 5. Mark Patient as No-Show
```bash
curl -X POST http://localhost:3000/api/queue/no-show \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "queueId": "507f1f77bcf86cd799439013",
    "reason": "Patient did not arrive"
  }'
```

### 6. Get Department Statistics
```bash
curl -X GET http://localhost:3000/api/queue/stats/General \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "department": "General",
  "statistics": {
    "totalPatients": 10,
    "waitingPatients": 5,
    "inProgressPatients": 1,
    "completedPatients": 4,
    "avgConsultationTime": "18 minutes"
  }
}
```

---

## 🔒 Protected Routes Tests

### 1. Admin Dashboard (Admin Only)
```bash
curl -X GET http://localhost:3000/api/admin/dashboard \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

This will fail if using non-admin token:
```json
{
  "success": false,
  "message": "Access denied. You need one of these roles: Admin"
}
```

### 2. Doctor Queue (Doctor Only)
```bash
curl -X GET http://localhost:3000/api/doctor/queue \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

### 3. Receptionist Register Patient (Receptionist Only)
```bash
curl -X POST http://localhost:3000/api/receptionist/register-patient \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $RECEPTIONIST_TOKEN" \
  -d '{
    "name": "Test Patient",
    "phoneNumber": "123-456-7890"
  }'
```

### 4. Protected Profile (All Authenticated Users)
```bash
curl -X GET http://localhost:3000/api/protected/profile \
  -H "Authorization: Bearer $TOKEN"
```

### 5. Health Check for Authenticated Users
```bash
curl -X GET http://localhost:3000/api/protected/health \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🔌 Socket.io Testing

### Using Node.js Client

Install socket.io-client:
```bash
npm install socket.io-client
```

Create a test file `socketTest.js`:

```javascript
const io = require('socket.io-client');

const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to server');
  socket.emit('userJoined', 'doctor_123');
});

// Listen for queue updates
socket.on('queueUpdate', (data) => {
  console.log('Queue updated:', data);
});

// Emit queue update
setTimeout(() => {
  socket.emit('queueUpdated', {
    patientId: 'PAT123',
    department: 'General',
    priority: 'Urgent',
    tokenNumber: 10
  });
}, 2000);

// Listen for patient called
socket.on('patientCalledNotification', (data) => {
  console.log('Patient called:', data);
});

// Emit patient called
setTimeout(() => {
  socket.emit('patientCalled', {
    patientId: 'PAT123',
    doctor: 'Dr. Smith',
    department: 'General'
  });
}, 4000);

socket.on('disconnect', () => {
  console.log('Disconnected from server');
});
```

Run:
```bash
node socketTest.js
```

---

## 🐛 Common Issues & Solutions

### Issue 1: "No token provided"
**Error:**
```json
{
  "success": false,
  "message": "No token provided. Please provide a valid JWT token."
}
```

**Solution:** Include Authorization header in request:
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Issue 2: "Token has expired"
**Error:**
```json
{
  "success": false,
  "message": "Token has expired. Please login again."
}
```

**Solution:** Login again to get a new token:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "doctor@hospital.com",
    "password": "DoctorPass123"
  }'
```

### Issue 3: "Access denied"
**Error:**
```json
{
  "success": false,
  "message": "Access denied. You need one of these roles: Admin"
}
```

**Solution:** Use a token from a user with the correct role.

### Issue 4: "MongoDB connection error"
**Error:** Server won't start

**Solution:**
1. Ensure MongoDB is running: `mongod`
2. Check MONGODB_URI in .env
3. Verify MongoDB credentials if using Atlas

### Issue 5: "Patient not found"
**Error:**
```json
{
  "success": false,
  "message": "Patient not found"
}
```

**Solution:** Register patient first, then use the correct patient ID.

---

## 📊 Test Flow Example

Complete workflow to test the system:

```bash
# 1. Register as different users
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Test",
    "email": "doctor@test.com",
    "password": "Pass123",
    "role": "Doctor"
  }'

# Save the token from response
DOCTOR_TOKEN="..."

# 2. Register as receptionist
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Receptionist",
    "email": "receptionist@test.com",
    "password": "Pass123",
    "role": "Receptionist"
  }'

RECEPTIONIST_TOKEN="..."

# 3. Register patient (as receptionist)
PATIENT_RESPONSE=$(curl -X POST http://localhost:3000/api/patient/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $RECEPTIONIST_TOKEN" \
  -d '{
    "name": "Patient Test",
    "phoneNumber": "123-456-7890",
    "dateOfBirth": "1990-01-01",
    "gender": "Male"
  }')

PATIENT_ID=$(echo $PATIENT_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)

# 4. Add to queue (as receptionist)
curl -X POST http://localhost:3000/api/patient/add-to-queue \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $RECEPTIONIST_TOKEN" \
  -d "{
    \"patientId\": \"$PATIENT_ID\",
    \"department\": \"General\"
  }"

# 5. View queue (as doctor)
curl -X GET http://localhost:3000/api/queue/department/General \
  -H "Authorization: Bearer $DOCTOR_TOKEN"

# 6. Call next patient (as doctor)
curl -X POST http://localhost:3000/api/queue/call-next \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $DOCTOR_TOKEN" \
  -d '{"department": "General"}'

# 7. Complete consultation (as doctor)
curl -X POST http://localhost:3000/api/queue/complete \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $DOCTOR_TOKEN" \
  -d '{
    "queueId": "QUEUE_ID_FROM_PREVIOUS_RESPONSE",
    "notes": "Patient treated"
  }'
```

---

## 📝 Notes

- All timestamps are in UTC (ISO 8601 format)
- Token expiration: 1 hour
- Priority levels: Emergency > Urgent > Normal > Low
- Maximum request body size: 10MB
- CORS is enabled for all origins by default

---

Happy Testing! 🚀
