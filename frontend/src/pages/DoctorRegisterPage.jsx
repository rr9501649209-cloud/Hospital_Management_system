import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import ErrorAlert from '../components/ErrorAlert';
import SuccessAlert from '../components/SuccessAlert';
import AppLogo from '../components/AppLogo';

const departments = [
  'General',
  'OPD',
  'Emergency',
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Lab',
  'Pharmacy',
];

/**
 * Public doctor registration page.
 */
const DoctorRegisterPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    department: 'General',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name || !formData.email || !formData.password || !formData.department) {
      setError('Please fill all required fields.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    try {
      setLoading(true);
      await api.doctor.register({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        department: formData.department,
      });

      setSuccess('Doctor registration successful. Redirecting to login...');
      setTimeout(() => navigate('/login', { replace: true }), 1200);
    } catch (requestError) {
      setError(requestError.message || 'Failed to register doctor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-form w-full max-w-md rounded-lg shadow-2xl">
        <div className="mb-6 text-center">
          <div className="flex justify-center">
            <AppLogo size="lg" showText={false} />
          </div>
          <p className="eyebrow mt-4">Clinical access</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-950">Doctor Registration</h2>
          <p className="mt-1 text-slate-500">Create your doctor account</p>
        </div>

        {error ? <ErrorAlert message={error} onDismiss={() => setError('')} /> : null}
        {success ? <SuccessAlert message={success} onDismiss={() => setSuccess('')} /> : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block font-semibold text-slate-700">Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input-field w-full"
              required
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-slate-700">Email *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="input-field w-full"
              required
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-slate-700">Password *</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="input-field w-full"
              required
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-slate-700">Department *</label>
            <select
              name="department"
              value={formData.department}
              onChange={handleChange}
              className="input-field w-full"
              required
            >
              {departments.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Registering...' : 'Register Doctor'}
          </button>
        </form>

        <p className="mt-6 text-center text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default DoctorRegisterPage;
