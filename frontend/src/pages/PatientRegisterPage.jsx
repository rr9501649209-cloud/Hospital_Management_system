import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import AppLogo from '../components/AppLogo';

export default function PatientRegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    contact: '',
    password: '',
    dateOfBirth: '',
    gender: '',
    department: 'OPD',
    symptoms: '',
    priority: 'Normal',
    email: '',
    address: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (
      !formData.name ||
      !formData.contact ||
      !formData.password ||
      !formData.dateOfBirth ||
      !formData.gender ||
      !formData.department ||
      !formData.symptoms ||
      !formData.priority
    ) {
      setError('Please fill all required fields.');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        name: formData.name,
        contact: formData.contact,
        password: formData.password,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        department: formData.department,
        symptoms: formData.symptoms,
        priority: formData.priority,
        email: formData.email,
        address: formData.address,
      };

      console.log('Patient registration payload:', payload);

      const response = await api.patient.register(payload);
      console.log('Patient registered successfully:', response);

      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to register patient');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell py-12">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <AppLogo size="lg" showText={false} />
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold text-white">
          Patient Registration
        </h2>
        <p className="mt-2 text-center text-sm text-sky-50">
          Register to join the hospital queue
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-lg border border-white/60 bg-white px-4 py-8 shadow-2xl sm:px-10">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="name" className="block text-sm font-semibold text-slate-700">
                Full Name
              </label>
              <div className="mt-1">
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Enter your full name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="dateOfBirth" className="block text-sm font-semibold text-slate-700">
                  Date of Birth
                </label>
                <div className="mt-1">
                  <input
                    id="dateOfBirth"
                    name="dateOfBirth"
                    type="date"
                    required
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="gender" className="block text-sm font-semibold text-slate-700">
                  Gender
                </label>
                <div className="mt-1">
                  <select
                    id="gender"
                    name="gender"
                    required
                    value={formData.gender}
                    onChange={handleChange}
                    className="input-field"
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                  Password
                </label>
                <div className="mt-1">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="Create a password"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="priority" className="block text-sm font-semibold text-slate-700">
                  Priority
                </label>
                <div className="mt-1">
                  <select
                    id="priority"
                    name="priority"
                    required
                    value={formData.priority}
                    onChange={handleChange}
                    className="input-field"
                  >
                    <option value="Emergency">Emergency</option>
                    <option value="Urgent">Urgent</option>
                    <option value="Normal">Normal</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="department" className="block text-sm font-semibold text-slate-700">
                Department
              </label>
              <div className="mt-1">
                <select
                  id="department"
                  name="department"
                  required
                  value={formData.department}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="OPD">OPD</option>
                  <option value="Lab">Lab</option>
                  <option value="Pharmacy">Pharmacy</option>
                  <option value="General">General</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="contact" className="block text-sm font-semibold text-slate-700">
                Contact Number
              </label>
              <div className="mt-1">
                <input
                  id="contact"
                  name="contact"
                  type="tel"
                  required
                  value={formData.contact}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Enter your contact number"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
                Email (optional)
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Enter your email address"
                />
              </div>
            </div>

            <div>
              <label htmlFor="address" className="block text-sm font-semibold text-slate-700">
                Address (optional)
              </label>
              <div className="mt-1">
                <input
                  id="address"
                  name="address"
                  type="text"
                  value={formData.address}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Enter your address"
                />
              </div>
            </div>

            <div>
              <label htmlFor="symptoms" className="block text-sm font-semibold text-slate-700">
                Symptoms
              </label>
              <div className="mt-1">
                <textarea
                  id="symptoms"
                  name="symptoms"
                  rows={4}
                  required
                  value={formData.symptoms}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Describe your symptoms"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? 'Registering...' : 'Register Patient'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white px-2 text-slate-500">
                  Already have an account?
                </span>
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={() => navigate('/login')}
                className="btn-secondary w-full"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
