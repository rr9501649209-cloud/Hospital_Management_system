import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import AppLogo from '../components/AppLogo';

const decodeTokenRole = (token) => {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return json.role;
  } catch {
    return null;
  }
};

const getRolePath = (role) => {
  const normalized = String(role || '').toLowerCase();
  if (normalized.includes('admin')) return '/admin';
  if (normalized.includes('doctor')) return '/doctor';
  if (normalized.includes('reception')) return '/reception';
  if (normalized.includes('patient')) return '/patient';
  return '/login';
};

/**
 * Login page for staff and patients.
 */
const LoginPage = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      setError('Contact/email and password are required');
      return;
    }

    try {
      const data = await login({ identifier: identifier.trim(), password });
      const role = data?.user?.role || data?.role || decodeTokenRole(data?.token);
      navigate(getRolePath(role), { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Invalid credentials');
    }
  };

  if (isLoading) return <LoadingSpinner message="Logging in..." />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center p-4">
      <div className="card max-w-md w-full bg-white rounded-lg shadow-2xl">
        <div className="text-center mb-6">
          <div className="flex justify-center">
            <AppLogo size="lg" showText={false} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mt-3">Hospital Queue Login</h2>
          <p className="text-gray-600 mt-1">Smart Queue Management System</p>
        </div>

        {error ? <ErrorAlert message={error} onDismiss={() => setError('')} /> : null}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">Email or Contact</label>
            <input
              type="text"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="Email address or contact number"
              className="input-field w-full"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 font-semibold mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              className="input-field w-full"
              required
            />
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full mb-4">
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="text-center text-gray-600">
          New patient?{' '}
          <Link to="/patient-register" className="text-blue-600 hover:underline font-semibold">
            Register here
          </Link>
        </p>
        <p className="text-center text-gray-600 mt-2">
          New doctor?{' '}
          <Link to="/doctor-register" className="text-blue-600 hover:underline font-semibold">
            Register here
          </Link>
        </p>
        <p className="text-center text-gray-600 mt-2">
          Staff account?{' '}
          <Link to="/register" className="text-blue-600 hover:underline font-semibold">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
