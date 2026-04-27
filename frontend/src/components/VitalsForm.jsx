import React from 'react';

/**
 * Form for recording vitals to update patient priority/triage.
 */
const VitalsForm = ({ vitals, onInputChange, onSubmit, loading = false }) => {
  return (
    <form onSubmit={onSubmit} className="card max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Patient Vitals</h2>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-gray-700 font-semibold mb-2">BP (Systolic) *</label>
          <input
            type="number"
            name="bp_systolic"
            value={vitals.bp_systolic || ''}
            onChange={onInputChange}
            required
            className="input-field w-full"
            placeholder="120"
          />
        </div>

        <div>
          <label className="block text-gray-700 font-semibold mb-2">BP (Diastolic) *</label>
          <input
            type="number"
            name="bp_diastolic"
            value={vitals.bp_diastolic || ''}
            onChange={onInputChange}
            required
            className="input-field w-full"
            placeholder="80"
          />
        </div>

        <div>
          <label className="block text-gray-700 font-semibold mb-2">Temperature (C) *</label>
          <input
            type="number"
            step="0.1"
            name="temperature"
            value={vitals.temperature || ''}
            onChange={onInputChange}
            required
            className="input-field w-full"
            placeholder="98.6"
          />
        </div>

        <div>
          <label className="block text-gray-700 font-semibold mb-2">Heart Rate (bpm) *</label>
          <input
            type="number"
            name="heartRate"
            value={vitals.heartRate || ''}
            onChange={onInputChange}
            required
            className="input-field w-full"
            placeholder="72"
          />
        </div>

        <div className="col-span-2">
          <label className="block text-gray-700 font-semibold mb-2">
            Respiratory Rate *
          </label>
          <input
            type="number"
            name="respiratoryRate"
            value={vitals.respiratoryRate || ''}
            onChange={onInputChange}
            required
            className="input-field w-full"
            placeholder="16"
          />
        </div>
      </div>

      <div className="mt-6">
        <label className="block text-gray-700 font-semibold mb-2">Notes</label>
        <textarea
          name="notes"
          value={vitals.notes || ''}
          onChange={onInputChange}
          className="input-field w-full h-20"
          placeholder="Additional notes..."
        />
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full mt-6">
        {loading ? 'Saving...' : 'Save Vitals'}
      </button>
    </form>
  );
};

export default VitalsForm;
