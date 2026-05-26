import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import SuccessAlert from '../components/SuccessAlert';
import InsightShowcase from '../components/InsightShowcase';
import { api } from '../services/api';

const initialFormState = {
  name: '',
  email: '',
  contact: '',
  age: '',
  gender: '',
  department: 'OPD',
  priority: 'Normal',
  symptoms: '',
  address: '',
};

/**
 * Receptionist dashboard for registering walk-in patients.
 */
const ReceptionDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [formData, setFormData] = useState(initialFormState);
  const [recentRegistrations, setRecentRegistrations] = useState([]);

  const handleFormInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) return 'Patient name is required';
    if (!formData.contact.trim()) return 'Contact number is required';
    if (!formData.age || Number(formData.age) <= 0) return 'Valid age is required';
    if (!formData.gender) return 'Gender is required';
    if (!formData.department) return 'Department is required';
    if (!formData.symptoms.trim()) return 'Symptoms are required';
    if (!formData.priority) return 'Priority is required';
    return null;
  };

  const handleRegistration = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const validationMessage = validateForm();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim() || undefined,
      contact: formData.contact.trim(),
      age: Number(formData.age),
      gender: formData.gender,
      department: formData.department,
      priority: formData.priority,
      symptoms: formData.symptoms.trim(),
      address: formData.address.trim() || undefined,
      chief_complaint: formData.symptoms.trim(),
    };

    console.log('Register patient payload:', payload);

    try {
      setLoading(true);
      const response = await api.receptionist.registerPatient(payload);

      if (!response.success) {
        setError(response.message || 'Registration failed');
        return;
      }

      const entry = {
        patientName: response.patient?.name || payload.name,
        contact: response.patient?.phoneNumber || payload.contact,
        department: response.queue?.department || payload.department,
        tokenNumber: response.queue?.tokenNumber,
        priority: response.queue?.priority || payload.priority,
        waitTime: response.queue?.estimatedWaitTimeLabel || 'N/A',
      };

      setRecentRegistrations((prev) => [entry, ...prev].slice(0, 20));
      setSuccess(
        `Patient registered successfully. Token #${response.queue?.tokenNumber || '-'}`
      );
      setFormData(initialFormState);
      setShowRegistrationForm(false);
    } catch (requestError) {
      setError(requestError.message || 'Error registering patient');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !recentRegistrations.length) {
    return <LoadingSpinner message="Registering patient..." />;
  }

  return (
    <div className="premium-shell">
      <Navbar />

      <div className="container py-8">
        <div className="page-hero flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">Front desk flow</p>
            <h1 className="page-title">Receptionist Dashboard</h1>
            <p className="page-subtitle">
              Register walk-in patients, assign priority, and issue queue tokens quickly.
            </p>
          </div>
          <button onClick={() => setShowRegistrationForm(true)} className="btn-primary">
            + Register New Patient
          </button>
        </div>

        {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}
        {success && <SuccessAlert message={success} onDismiss={() => setSuccess('')} />}

        <InsightShowcase
          eyebrow="Front desk stories"
          title="Registration that feels fast and clear"
          subtitle="Photo-led cards give the dashboard a modern healthcare operations feel while teams keep working."
        />

        {showRegistrationForm && (
          <div className="modal-backdrop">
            <div className="modal-panel">
              <div className="sticky top-0 flex items-center justify-between border-b bg-white p-5">
                <div>
                  <p className="eyebrow">New token</p>
                  <h2 className="text-xl font-bold text-slate-950">Register New Patient</h2>
                </div>
                <button
                  onClick={() => setShowRegistrationForm(false)}
                  className="text-xl font-bold text-slate-500 hover:text-slate-900"
                >
                  x
                </button>
              </div>
              <div className="max-h-[72vh] overflow-y-auto p-5">
                <form onSubmit={handleRegistration} className="space-y-4">
                  <div>
                    <label className="mb-2 block font-semibold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleFormInputChange}
                      className="input-field w-full"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block font-semibold text-slate-700">
                      Contact Number *
                    </label>
                    <input
                      type="tel"
                      name="contact"
                      value={formData.contact}
                      onChange={handleFormInputChange}
                      className="input-field w-full"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block font-semibold text-slate-700">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleFormInputChange}
                      className="input-field w-full"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block font-semibold text-slate-700">Age *</label>
                      <input
                        type="number"
                        min="0"
                        name="age"
                        value={formData.age}
                        onChange={handleFormInputChange}
                        className="input-field w-full"
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-2 block font-semibold text-slate-700">Gender *</label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleFormInputChange}
                        className="input-field w-full"
                        required
                      >
                        <option value="">Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block font-semibold text-slate-700">
                        Department *
                      </label>
                      <select
                        name="department"
                        value={formData.department}
                        onChange={handleFormInputChange}
                        className="input-field w-full"
                        required
                      >
                        <option value="OPD">OPD</option>
                        <option value="General">General</option>
                        <option value="Emergency">Emergency</option>
                        <option value="Cardiology">Cardiology</option>
                        <option value="Neurology">Neurology</option>
                        <option value="Orthopedics">Orthopedics</option>
                        <option value="Pediatrics">Pediatrics</option>
                        <option value="Lab">Lab</option>
                        <option value="Pharmacy">Pharmacy</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block font-semibold text-slate-700">Priority *</label>
                      <select
                        name="priority"
                        value={formData.priority}
                        onChange={handleFormInputChange}
                        className="input-field w-full"
                        required
                      >
                        <option value="Emergency">Emergency</option>
                        <option value="Urgent">Urgent</option>
                        <option value="Normal">Normal</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block font-semibold text-slate-700">Address</label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleFormInputChange}
                      className="input-field w-full"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block font-semibold text-slate-700">Symptoms *</label>
                    <textarea
                      name="symptoms"
                      value={formData.symptoms}
                      onChange={handleFormInputChange}
                      className="input-field w-full h-24"
                      placeholder="Describe symptoms or chief complaint"
                      required
                    />
                  </div>

                  <button type="submit" disabled={loading} className="btn-primary w-full">
                    {loading ? 'Registering...' : 'Register Patient'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <h2 className="section-title mb-4">Recent Registrations</h2>
          {recentRegistrations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-slate-600">
              No recent registrations yet.
            </div>
          ) : (
            <div className="space-y-4">
              {recentRegistrations.map((registration, index) => (
                <div key={`${registration.tokenNumber}-${index}`} className="premium-table-row">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                  <p className="font-semibold text-slate-950">{registration.patientName}</p>
                  <p className="text-sm text-slate-600">Contact: {registration.contact}</p>
                  <p className="text-sm text-slate-600">
                    Department: {registration.department} | Priority: {registration.priority}
                  </p>
                    </div>
                    <div className="dynamic-strip rounded-lg bg-sky-50 px-4 py-3 text-right">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Token</p>
                      <p className="text-2xl font-bold text-blue-800">#{registration.tokenNumber || '-'}</p>
                      <p className="text-xs text-slate-500">Wait: {registration.waitTime}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReceptionDashboard;
