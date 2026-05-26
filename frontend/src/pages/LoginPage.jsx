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
    <div className="auth-shell">
      <div className="auth-panel">
        <div className="auth-copy">
          <div>
            <AppLogo size="md" textClassName="text-white" />
            <p className="mt-16 text-sm font-bold uppercase tracking-[0.22em] text-sky-100">
              Premium care coordination
            </p>
            <h1 className="mt-4 text-5xl font-bold leading-tight">
              Command every queue, department, and patient handoff with clarity.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-sky-50">
              A focused hospital operations cockpit for administrators, doctors,
              reception teams, and patients.
            </p>
            <div className="hero-photo-card">
              <img
                src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1000&q=80"
                alt=""
              />
              <div className="hero-photo-caption">
                <span className="font-semibold">Smart queue visibility</span>
                <span className="live-dot" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div className="floating-card rounded-lg border border-white/20 bg-white/10 p-4">
              <p className="text-2xl font-bold">Live</p>
              <p className="text-sky-50">Queue sync</p>
            </div>
            <div className="floating-card stagger-2 rounded-lg border border-white/20 bg-white/10 p-4">
              <p className="text-2xl font-bold">Role</p>
              <p className="text-sky-50">Smart access</p>
            </div>
            <div className="floating-card stagger-3 rounded-lg border border-white/20 bg-white/10 p-4">
              <p className="text-2xl font-bold">Fast</p>
              <p className="text-sky-50">Patient flow</p>
            </div>
          </div>
        </div>

        <div className="auth-form">
          <div className="mb-8 text-center">
            <div className="flex justify-center lg:hidden">
              <AppLogo size="lg" showText={false} />
            </div>
            <p className="eyebrow">Secure access</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-950">Welcome back</h2>
            <p className="mt-2 text-slate-500">Sign in with your registered email or contact.</p>
          </div>

          {error ? <ErrorAlert message={error} onDismiss={() => setError('')} /> : null}

          <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block font-semibold text-slate-700">Email or Contact</label>
            <input
              type="text"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="Email address or contact number"
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-slate-700">Password</label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              className="input-field"
              required
            />
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="mt-8 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-600">
        <p>
          New patient?{' '}
          <Link to="/patient-register" className="font-semibold text-blue-600 hover:underline">
            Register here
          </Link>
        </p>
        <p>
          New doctor?{' '}
          <Link to="/doctor-register" className="font-semibold text-blue-600 hover:underline">
            Register here
          </Link>
        </p>
        <p>
          Staff account?{' '}
          <Link to="/register" className="font-semibold text-blue-600 hover:underline">
            Register here
          </Link>
        </p>
        </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
