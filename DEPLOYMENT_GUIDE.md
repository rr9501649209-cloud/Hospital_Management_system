# Hospital Management System Deployment Guide

-----------------------------------

SECTION 1: WHAT TO DEPLOY WHERE

- Backend -> Deploy on Render
- Frontend -> Deploy on Netlify (or Vercel)

-----------------------------------

SECTION 2: BACKEND DEPLOY STEPS

1. Push your project to GitHub.
2. Go to Render: https://render.com
3. Click `New +` -> `Web Service`.
4. Connect your GitHub repository.
5. Configure service:
   - Root Directory: `backend`
   - Environment: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Add Environment Variables in Render:
   - `PORT=3000`
   - `MONGO_URI=<your mongodb atlas uri or local/dev uri>`
   - `JWT_SECRET=<your strong secret>`
   - `CORS_ORIGIN=https://your-frontend.netlify.app`
7. Click `Create Web Service`.
8. After deploy, copy backend URL (example):
   - `https://your-backend.onrender.com`

-----------------------------------

SECTION 3: FRONTEND DEPLOY STEPS

1. Go to Netlify: https://netlify.com
2. Click `Add new site` -> `Import an existing project`.
3. Connect GitHub and select your repo.
4. Configure build:
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `dist`
5. Add Environment Variable in Netlify:
   - `VITE_API_URL=https://your-backend.onrender.com/api`
6. Deploy site.
7. After deploy, copy frontend URL (example):
   - `https://your-frontend.netlify.app`

-----------------------------------

SECTION 4: IMPORTANT LINKS (GENERATE EXAMPLES)

- Backend URL:
  `https://your-backend.onrender.com`

- Frontend URL:
  `https://your-frontend.netlify.app`

-----------------------------------

SECTION 5: WHERE TO PASTE THESE LINKS

1. Frontend `.env` file:
   - File: `frontend/.env`
   - Set:
     `VITE_API_URL=https://your-backend.onrender.com/api`

2. Socket connection:
   - Already implemented to use backend base URL derived from `VITE_API_URL`.
   - Doctor dashboard file: `frontend/src/pages/DoctorDashboard.jsx`
   - Patient dashboard file: `frontend/src/pages/PatientDashboard.jsx`
   - Logic used:
     `const SOCKET_URL = VITE_API_URL.replace('/api', '')`

3. Backend CORS:
   - In Render environment variables, set:
     `CORS_ORIGIN=https://your-frontend.netlify.app`

-----------------------------------

SECTION 6: FILE LOCATIONS

- Frontend env file:
  `frontend/.env`

- Backend env file:
  `backend/.env`

- Frontend API service layer:
  `frontend/src/services/api.js`

- Backend database config:
  `backend/config/database.js`

-----------------------------------

SECTION 7: FINAL CHECKLIST

- [ ] No localhost URLs in production env values
- [ ] `VITE_API_URL` points to deployed backend `/api`
- [ ] `MONGO_URI` is set (Atlas or server DB)
- [ ] `JWT_SECRET` is set to a strong value
- [ ] `CORS_ORIGIN` equals deployed frontend URL
- [ ] Backend service is healthy (`/api/health` works)
- [ ] Frontend loads and can call backend APIs
- [ ] Register/Login works
- [ ] Patient registration works
- [ ] Doctor queue and Call Next works

-----------------------------------
