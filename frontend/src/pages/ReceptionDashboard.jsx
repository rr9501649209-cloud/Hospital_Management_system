import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import SuccessAlert from '../components/SuccessAlert';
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
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container py-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-8">Receptionist Dashboard</h1>

        {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}
        {success && <SuccessAlert message={success} onDismiss={() => setSuccess('')} />}

        {showRegistrationForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-lg max-w-xl w-full my-8">
              <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
                <h2 className="font-bold text-lg">Register New Patient</h2>
                <button
                  onClick={() => setShowRegistrationForm(false)}
                  className="text-gray-500 hover:text-gray-700 font-bold text-xl"
                >
                  x
                </button>
              </div>
              <div className="p-4 max-h-[70vh] overflow-y-auto">
                <form onSubmit={handleRegistration}>
                  <div className="mb-4">
                    <label className="block text-gray-700 font-semibold mb-2">Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleFormInputChange}
                      className="input-field w-full"
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-gray-700 font-semibold mb-2">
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

                  <div className="mb-4">
                    <label className="block text-gray-700 font-semibold mb-2">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleFormInputChange}
                      className="input-field w-full"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">Age *</label>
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
                      <label className="block text-gray-700 font-semibold mb-2">Gender *</label>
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">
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
                      <label className="block text-gray-700 font-semibold mb-2">Priority *</label>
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

                  <div className="mb-4">
                    <label className="block text-gray-700 font-semibold mb-2">Address</label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleFormInputChange}
                      className="input-field w-full"
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-gray-700 font-semibold mb-2">Symptoms *</label>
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

        <div className="mb-6">
          <button
            onClick={() => setShowRegistrationForm(true)}
            className="btn-primary px-6 py-3 text-lg"
          >
            + Register New Patient
          </button>
        </div>

        <div className="card">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Recent Registrations</h2>
          {recentRegistrations.length === 0 ? (
            <div className="text-center py-8 text-gray-600">No recent registrations yet.</div>
          ) : (
            <div className="space-y-4">
              {recentRegistrations.map((registration, index) => (
                <div key={`${registration.tokenNumber}-${index}`} className="card bg-white p-4 border">
                  <p className="font-semibold text-gray-800">{registration.patientName}</p>
                  <p className="text-gray-600 text-sm">Contact: {registration.contact}</p>
                  <p className="text-gray-600 text-sm">
                    Department: {registration.department} | Priority: {registration.priority}
                  </p>
                  <p className="text-gray-600 text-sm">
                    Token: #{registration.tokenNumber || '-'} | Wait: {registration.waitTime}
                  </p>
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
