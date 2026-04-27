import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorAlert from '../components/ErrorAlert';
import SuccessAlert from '../components/SuccessAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import AppLogo from '../components/AppLogo';

/**
 * Staff registration page (Admin/Doctor/Receptionist).
 */
const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    department: 'General',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();

  const roles = [
    { value: 'Admin', label: 'Administrator' },
    { value: 'Doctor', label: 'Doctor' },
    { value: 'Receptionist', label: 'Receptionist' },
  ];

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name || !formData.email || !formData.password || !formData.role) {
      setError('All fields are required');
      return;
    }

    if (formData.role === 'Doctor' && !formData.department) {
      setError('Department is required for doctor role');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    try {
      const response = await register({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: formData.role,
        department: formData.role === 'Doctor' ? formData.department : undefined,
      });

      setSuccess('Registration successful. Redirecting...');
      setTimeout(() => {
        const role = response?.user?.role || formData.role;
        if (role === 'Admin') navigate('/admin', { replace: true });
        else if (role === 'Doctor') navigate('/doctor', { replace: true });
        else navigate('/reception', { replace: true });
      }, 1200);
    } catch (requestError) {
      setError(requestError.message || 'Registration failed. Email may already be in use.');
    }
  };

  if (isLoading) return <LoadingSpinner message="Creating account..." />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center p-4">
      <div className="card max-w-md w-full bg-white rounded-lg shadow-2xl">
        <div className="text-center mb-6">
          <div className="flex justify-center">
            <AppLogo size="lg" showText={false} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mt-2">Create Staff Account</h2>
          <p className="text-gray-600 mt-1">Hospital Queue System</p>
        </div>

        {error ? <ErrorAlert message={error} onDismiss={() => setError('')} /> : null}
        {success ? (
          <SuccessAlert message={success} onDismiss={() => setSuccess('')} autoDismissMs={2000} />
        ) : null}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">Full Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="John Doe"
              className="input-field w-full"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">Email Address *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="your@email.com"
              className="input-field w-full"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">Role *</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleInputChange}
              className="input-field w-full"
              required
            >
              <option value="">Select a role</option>
              {roles.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          {formData.role === 'Doctor' ? (
            <div className="mb-4">
              <label className="block text-gray-700 font-semibold mb-2">Department *</label>
              <select
                name="department"
                value={formData.department}
                onChange={handleInputChange}
                className="input-field w-full"
                required
              >
                <option value="General">General</option>
                <option value="OPD">OPD</option>
                <option value="Emergency">Emergency</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Neurology">Neurology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Lab">Lab</option>
                <option value="Pharmacy">Pharmacy</option>
              </select>
            </div>
          ) : null}

          <div className="mb-4">
            <label className="block text-gray-700 font-semibold mb-2">Password *</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder="Minimum 6 characters"
              className="input-field w-full"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 font-semibold mb-2">Confirm Password *</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              placeholder="Re-enter password"
              className="input-field w-full"
              required
            />
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full mb-4">
            {isLoading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="text-center text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 hover:underline font-semibold">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
