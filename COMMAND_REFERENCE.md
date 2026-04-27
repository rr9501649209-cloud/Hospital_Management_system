# 🎯 Quick Command Reference

Essential commands for running and testing the Hospital Queue Management System.

## 🚀 Server Commands

### Start Development Server
```bash
npm run dev
```
*Starts server with auto-reload on file changes. Uses nodemon.*

### Start Production Server
```bash
npm start
```
*Starts server normally without auto-reload.*

### Install Dependencies
```bash
npm install
```
*Installs all required packages from package.json*

---

## 🔐 Authentication Commands

### Register Admin User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin Name",
    "email": "admin@hospital.com",
    "password": "AdminPass123",
    "role": "Admin"
  }'
```

### Register Doctor User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Name",
    "email": "doctor@hospital.com",
    "password": "DoctorPass123",
    "role": "Doctor"
  }'
```

### Register Receptionist User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Receptionist Name",
    "email": "receptionist@hospital.com",
    "password": "ReceptionPass123",
    "role": "Receptionist"
  }'
```

### Login User
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "doctor@hospital.com",
    "password": "DoctorPass123"
  }'
```

### Save Token to Variable
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Get Current User Profile
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

---

## 👥 Patient Management Commands

### Register Patient
```bash
curl -X POST http://localhost:3000/api/patient/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "John Doe",
    "phoneNumber": "555-1234",
    "dateOfBirth": "1990-01-15",
    "gender": "Male",
    "address": "123 Main St"
  }'
```

### Add Patient to Queue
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
      "heartRate": 95
    }
  }'
```

### Get Patient Details
```bash
curl -X GET http://localhost:3000/api/patient/PATIENT_ID \
  -H "Authorization: Bearer $TOKEN"
```

### Update Patient Vitals
```bash
curl -X PUT http://localhost:3000/api/patient/PATIENT_ID/vitals \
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

## 📋 Queue Management Commands

### View Queue for Department
```bash
curl -X GET "http://localhost:3000/api/queue/department/General" \
  -H "Authorization: Bearer $TOKEN"
```

### View Waiting Queue Only
```bash
curl -X GET "http://localhost:3000/api/queue/department/General?status=waiting" \
  -H "Authorization: Bearer $TOKEN"
```

### Call Next Patient
```bash
curl -X POST http://localhost:3000/api/queue/call-next \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"department": "General"}'
```

### Save Queue ID
```bash
QUEUE_ID="507f1f77bcf86cd799439013"
```

### Complete Consultation
```bash
curl -X POST http://localhost:3000/api/queue/complete \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "queueId": "'"$QUEUE_ID"'",
    "notes": "Patient treated successfully"
  }'
```

### Get Patient Queue Position
```bash
curl -X GET "http://localhost:3000/api/queue/position/$QUEUE_ID" \
  -H "Authorization: Bearer $TOKEN"
```

### Mark Patient as No-Show
```bash
curl -X POST http://localhost:3000/api/queue/no-show \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "queueId": "'"$QUEUE_ID"'",
    "reason": "Patient did not arrive"
  }'
```

### Get Department Statistics
```bash
curl -X GET "http://localhost:3000/api/queue/stats/General" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🔒 Role-Based Access Commands

### Admin Dashboard (Admin Only)
```bash
curl -X GET http://localhost:3000/api/admin/dashboard \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Doctor Queue (Doctor Only)
```bash
curl -X GET http://localhost:3000/api/doctor/queue \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

### Protected Profile (All Users)
```bash
curl -X GET http://localhost:3000/api/protected/profile \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🏥 Health Check Commands

### Server Health
```bash
curl http://localhost:3000/api/health
```

### API Documentation
```bash
curl http://localhost:3000/api
```

---

## 🛠 MongoDB Commands (Local)

### Start MongoDB
```bash
# Windows (from MongoDB bin directory)
mongod

# Or if installed with npm
npm start
```

### Connect to MongoDB
```bash
mongo
```

### Show Databases
```javascript
show dbs
```

### Use Hospital Database
```javascript
use hospital-queue
```

### Show Collections
```javascript
show collections
```

### View Users
```javascript
db.users.find()
```

### View Patients
```javascript
db.patients.find()
```

### View Queue
```javascript
db.queues.find()
```

### Count Documents
```javascript
db.patients.countDocuments()
```

---

## 📝 Environment Variables (.env)

### View Current Config
```bash
cat .env
```

### Set Port
```
PORT=3000
```

### Set MongoDB URI
```
MONGODB_URI=mongodb://localhost:27017/hospital-queue
```

### Set JWT Secret
```
JWT_SECRET=your-secret-key-here
JWT_EXPIRE=1h
```

---

## 📊 All Available Endpoints

### Authentication
```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
POST   /api/auth/logout
```

### Patient
```
POST   /api/patient/register
POST   /api/patient/add-to-queue
GET    /api/patient/:patientId
PUT    /api/patient/:patientId/vitals
```

### Queue
```
GET    /api/queue/department/:department
POST   /api/queue/call-next
POST   /api/queue/complete
GET    /api/queue/position/:queueId
POST   /api/queue/no-show
GET    /api/queue/stats/:department
```

### Protected
```
GET    /api/admin/dashboard
GET    /api/doctor/queue
POST   /api/receptionist/register-patient
GET    /api/protected/profile
GET    /api/protected/health
```

### General
```
GET    /api/health
GET    /api
```

---

## 🔗 Useful Links

- **API Docs:** `http://localhost:3000/api`
- **Health Check:** `http://localhost:3000/api/health`
- **MongoDB:** `mongodb://localhost:27017`
- **GitHub:** Add your repo link

---

## 💾 Backup MongoDB

### Export Database
```bash
mongodump --db hospital-queue --out backup/
```

### Restore Database
```bash
mongorestore --db hospital-queue backup/hospital-queue/
```

---

## 🧪 Test Complete Workflow

```bash
# 1. Register users
curl -X POST http://localhost:3000/api/auth/register ...
TOKEN="token_here"

# 2. Register patient
curl -X POST http://localhost:3000/api/patient/register ...
PATIENT_ID="id_here"

# 3. Add to queue
curl -X POST http://localhost:3000/api/patient/add-to-queue ...
QUEUE_ID="id_here"

# 4. View queue
curl -X GET http://localhost:3000/api/queue/department/General ...

# 5. Call patient
curl -X POST http://localhost:3000/api/queue/call-next ...

# 6. Complete
curl -X POST http://localhost:3000/api/queue/complete ...
```

---

## 🐛 Debug Commands

### View Server Logs
```bash
# Server should print all requests
npm run dev
```

### Test Connectivity
```bash
curl http://localhost:3000/api/health
```

### Check Port Usage
```bash
# Windows PowerShell
netstat -ano | findstr :3000

# macOS/Linux
lsof -i :3000
```

### Kill Process on Port
```bash
# Windows
taskkill /PID <PID> /F

# macOS/Linux
kill -9 <PID>
```

---

## 📞 Common Issues

### Port Already in Use
```bash
# Change PORT in .env to 3001
npm run dev
```

### MongoDB Not Connecting
```bash
# Ensure MongoDB is running
mongod

# Or check connection string in .env
MONGODB_URI=mongodb://localhost:27017/hospital-queue
```

### Node Modules Issues
```bash
# Reinstall
rm -r node_modules
npm install
```

---

**Keep this file handy for quick reference! 🚀**
