import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DoctorRegisterPage from './pages/DoctorRegisterPage';
import AdminDashboard from './pages/AdminDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import ReceptionDashboard from './pages/ReceptionDashboard';
import PatientRegisterPage from './pages/PatientRegisterPage';
import PatientDashboard from './pages/PatientDashboard';
import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage from './pages/NotFoundPage';

const HomeRedirect = () => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const role = String(user?.role || '').toLowerCase();
  if (role.includes('admin')) return <Navigate to="/admin" replace />;
  if (role.includes('doctor')) return <Navigate to="/doctor" replace />;
  if (role.includes('reception')) return <Navigate to="/reception" replace />;
  if (role.includes('patient')) return <Navigate to="/patient" replace />;

  return <Navigate to="/login" replace />;
};

/**
 * Main App Component
 * Sets up routing with authentication context
 */
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/doctor-register" element={<DoctorRegisterPage />} />
          <Route path="/patient-register" element={<PatientRegisterPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="Admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctor"
            element={
              <ProtectedRoute requiredRole="Doctor">
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/reception"
            element={
              <ProtectedRoute requiredRole="Receptionist">
                <ReceptionDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/patient"
            element={
              <ProtectedRoute requiredRole="Patient">
                <PatientDashboard />
              </ProtectedRoute>
            }
          />

          {/* Default & 404 Routes */}
          <Route path="/" element={<HomeRedirect />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
