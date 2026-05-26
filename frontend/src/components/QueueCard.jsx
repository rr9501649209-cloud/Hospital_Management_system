import React from 'react';

const priorityBadgeMap = {
  Emergency: 'bg-rose-600 text-white',
  Urgent: 'bg-amber-500 text-white',
  Normal: 'bg-blue-600 text-white',
  Low: 'bg-slate-600 text-white',
};

const statusBadgeMap = {
  waiting: 'bg-blue-100 text-blue-800',
  'in-progress': 'bg-yellow-100 text-yellow-800',
  completed: 'bg-sky-100 text-sky-800',
  'no-show': 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-700',
};

/**
 * Queue row card for doctor queue listing.
 */
const QueueCard = ({ patient, isCurrent = false, onComplete, onRemove, onEnterVitals }) => {
  const tokenNumber = patient.tokenNumber || patient.queue?.tokenNumber || 'N/A';
  const patientName =
    patient.patientName || patient.patientId?.name || patient.patientDetails?.name || 'Unknown';
  const priority = patient.priority || 'Normal';
  const status = patient.status || 'waiting';
  const department = patient.department || 'N/A';
  const arrivedAt = patient.arrivedAt || patient.createdAt;

  return (
    <div
      className={`mb-3 rounded-lg border p-4 shadow-sm transition hover:shadow-md ${
        isCurrent ? 'dynamic-strip border-sky-300 bg-sky-50' : 'border-sky-100 bg-white'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <div
              className={`${
                priorityBadgeMap[priority] || 'bg-slate-600 text-white'
              } rounded-full px-3 py-1 font-bold`}
            >
              #{tokenNumber}
            </div>
            <span
              className={`px-3 py-1 rounded-full text-sm font-semibold ${
                statusBadgeMap[status] || 'bg-gray-100 text-gray-800'
              }`}
            >
              {status.toUpperCase()}
            </span>
            <span className="px-3 py-1 rounded-full text-sm font-semibold bg-slate-100 text-slate-700">
              {priority}
            </span>
            {patient.position ? (
              <span className="px-3 py-1 rounded-full text-sm font-semibold bg-indigo-100 text-indigo-800">
                Position {patient.position}
              </span>
            ) : null}
            {isCurrent ? (
              <span className="px-3 py-1 rounded-full text-sm font-semibold bg-sky-200 text-blue-950">
                Current Patient
              </span>
            ) : null}
          </div>

          <p className="font-semibold text-slate-950">{patientName}</p>
          <p className="text-sm text-slate-600">{department}</p>
          <p className="mt-1 text-xs text-slate-500">
            Arrived: {arrivedAt ? new Date(arrivedAt).toLocaleString() : 'N/A'}
          </p>
        </div>

        {(status === 'waiting' || status === 'in-progress') && (onComplete || onRemove) ? (
          <div className="flex flex-wrap gap-2">
            {status === 'in-progress' && onComplete ? (
              <button onClick={() => onComplete(patient)} className="btn-success text-sm px-3 py-1">
                Complete
              </button>
            ) : null}

            {onRemove ? (
              <button onClick={() => onRemove(patient)} className="btn-danger text-sm px-3 py-1">
                Remove
              </button>
            ) : null}

            {onEnterVitals ? (
              <button onClick={() => onEnterVitals(patient)} className="btn-secondary text-sm px-3 py-1">
                Enter Vitals
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default QueueCard;
