import React from 'react';

/**
 * Reusable patient registration form aligned with backend field names.
 */
const PatientForm = ({
  formData,
  onInputChange,
  onSubmit,
  loading = false,
  submitLabel = 'Submit',
}) => {
  return (
    <form onSubmit={onSubmit} className="card max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Patient Information</h2>

      <div className="mb-4">
        <label className="block text-gray-700 font-semibold mb-2">Full Name *</label>
        <input
          type="text"
          name="name"
          value={formData.name || ''}
          onChange={onInputChange}
          required
          className="input-field w-full"
          placeholder="John Doe"
        />
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-semibold mb-2">Contact *</label>
        <input
          type="tel"
          name="contact"
          value={formData.contact || ''}
          onChange={onInputChange}
          required
          className="input-field w-full"
          placeholder="+91 9999999999"
        />
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-semibold mb-2">Date of Birth *</label>
        <input
          type="date"
          name="dateOfBirth"
          value={formData.dateOfBirth || ''}
          onChange={onInputChange}
          required
          className="input-field w-full"
        />
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-semibold mb-2">Gender *</label>
        <select
          name="gender"
          value={formData.gender || ''}
          onChange={onInputChange}
          required
          className="input-field w-full"
        >
          <option value="">Select Gender</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div className="mb-4">
        <label className="block text-gray-700 font-semibold mb-2">Department *</label>
        <select
          name="department"
          value={formData.department || ''}
          onChange={onInputChange}
          required
          className="input-field w-full"
        >
          <option value="">Select Department</option>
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

      <div className="mb-4">
        <label className="block text-gray-700 font-semibold mb-2">Priority *</label>
        <select
          name="priority"
          value={formData.priority || 'Normal'}
          onChange={onInputChange}
          required
          className="input-field w-full"
        >
          <option value="Emergency">Emergency</option>
          <option value="Urgent">Urgent</option>
          <option value="Normal">Normal</option>
          <option value="Low">Low</option>
        </select>
      </div>

      <div className="mb-6">
        <label className="block text-gray-700 font-semibold mb-2">Symptoms *</label>
        <textarea
          name="symptoms"
          value={formData.symptoms || ''}
          onChange={onInputChange}
          required
          className="input-field w-full h-20"
          placeholder="Describe symptoms..."
        />
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? 'Processing...' : submitLabel}
      </button>
    </form>
  );
};

export default PatientForm;
