# 🚀 Quick Start Guide

## Get the Hospital Queue Management System Running in 5 Minutes!

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Ensure MongoDB is Running
```bash
# If MongoDB is installed locally
mongod
```

### Step 3: Start the Server
```bash
npm run dev
```

**Expected Output:**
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

### Step 4: Test the Server
```bash
# In another terminal:
curl http://localhost:3000/api/health
```

---

## 🧪 Quick Test Workflow

### 1. Register a Doctor
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Smith",
    "email": "doctor@hospital.com",
    "password": "Doctor123",
    "role": "Doctor"
  }'
```

**Copy the `token` from response**

### 2. Register a Receptionist
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sarah",
    "email": "receptionist@hospital.com",
    "password": "Receptionist123",
    "role": "Receptionist"
  }'
```

**Copy the `token` from response**

### 3. Register a Patient (As Receptionist)
```bash
# Save receptionist token to variable
export RECEPTIONIST_TOKEN="your_token_here"

curl -X POST http://localhost:3000/api/patient/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $RECEPTIONIST_TOKEN" \
  -d '{
    "name": "John Doe",
    "phoneNumber": "555-1234",
    "dateOfBirth": "1990-05-15",
    "gender": "Male"
  }'
```

**Copy the `patient.id` from response**

### 4. Add Patient to Queue (As Receptionist)
```bash
export PATIENT_ID="patient_id_from_above"

curl -X POST http://localhost:3000/api/patient/add-to-queue \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $RECEPTIONIST_TOKEN" \
  -d "{
    \"patientId\": \"$PATIENT_ID\",
    \"department\": \"General\",
    \"symptoms\": [\"fever\"]
  }"
```

### 5. View Queue (As Doctor)
```bash
export DOCTOR_TOKEN="doctor_token_from_registration"

curl -X GET "http://localhost:3000/api/queue/department/General" \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

### 6. Call Next Patient (As Doctor)
```bash
curl -X POST http://localhost:3000/api/queue/call-next \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $DOCTOR_TOKEN" \
  -d '{"department": "General"}'
```

### 7. Complete Consultation (As Doctor)
```bash
export QUEUE_ID="queue_id_from_previous_response"

curl -X POST http://localhost:3000/api/queue/complete \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $DOCTOR_TOKEN" \
  -d "{
    \"queueId\": \"$QUEUE_ID\",
    \"notes\": \"Patient treated successfully\"
  }"
```

---

## 📚 Documentation Files

- **README.md** - Complete system documentation and API reference
- **TESTING.md** - Comprehensive testing guide with all API examples
- **DEVELOPMENT.md** - Development guidelines and best practices
- **package.json** - Project dependencies

---

## 🗂 Project Structure

```
hospital-management-system/
├── models/           # Database schemas
├── controllers/      # Business logic
├── routes/          # API endpoints
├── middleware/      # Auth, validation
├── services/        # Triage, utilities
├── config/          # Database connection
├── utils/           # Error handling
├── app.js           # Express setup
├── server.js        # Server initialization
├── .env             # Environment variables
└── package.json     # Dependencies
```

---

## 🔐 Key Features

✅ **User Roles:** Admin, Doctor, Receptionist  
✅ **Authentication:** JWT with password hashing  
✅ **Patient Management:** Register & track patients  
✅ **Queue System:** Priority-based sorting  
✅ **Real-time Updates:** Socket.io notifications  
✅ **Triage System:** Auto-assign priority  
✅ **Wait Time Estimation:** Based on queue length  

---

## 🆘 Common Issues

**Q: "MongoDB connection error"**  
A: Make sure MongoDB is running. On Windows:
```bash
# In PowerShell as admin
net start MongoDB
```
Or ensure MongoDB Atlas connection string is correct in `.env`

**Q: "Port 3000 already in use"**  
A: Change port in `.env`:
```
PORT=3001
```

**Q: "Module not found errors"**  
A: Install dependencies:
```bash
npm install
```

---

## 🚀 Next Steps

1. **Read README.md** for complete API documentation
2. **Check TESTING.md** for detailed test examples
3. **Review DEVELOPMENT.md** for extending the system
4. **Customize** models and controllers for your needs

---

## 📞 API Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get profile |
| POST | `/api/patient/register` | Register patient |
| POST | `/api/patient/add-to-queue` | Add to queue |
| GET | `/api/queue/department/:dept` | View queue |
| POST | `/api/queue/call-next` | Call patient |
| POST | `/api/queue/complete` | Complete consultation |

---

## ✨ Happy Coding!

Your Hospital Queue Management System is ready to go! 🏥

For detailed documentation, see **README.md**
