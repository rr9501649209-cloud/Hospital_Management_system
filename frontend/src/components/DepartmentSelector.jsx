import React from 'react';

/**
 * DepartmentSelector Component
 * Dropdown for selecting hospital departments
 */
const DepartmentSelector = ({ value, onChange, label = 'Department' }) => {
  const departments = [
    'Cardiology',
    'Neurology',
    'Orthopedics',
    'Pediatrics',
    'General',
    'Emergency',
    'ICU',
    'Surgery'
  ];

  return (
    <div>
      {label && (
        <label className="block text-gray-700 font-semibold mb-2">
          {label} *
        </label>
      )}
      <select
        value={value}
        onChange={onChange}
        required
        className="input-field w-full"
      >
        <option value="">Select a department</option>
        {departments.map(dept => (
          <option key={dept} value={dept}>
            {dept}
          </option>
        ))}
      </select>
    </div>
  );
};

export default DepartmentSelector;
