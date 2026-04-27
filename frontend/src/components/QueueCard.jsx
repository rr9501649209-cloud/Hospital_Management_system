import React from 'react';

const priorityBadgeMap = {
  Emergency: 'bg-red-600',
  Urgent: 'bg-orange-500',
  Normal: 'bg-blue-600',
  Low: 'bg-gray-600',
};

const statusBadgeMap = {
  waiting: 'bg-blue-100 text-blue-800',
  'in-progress': 'bg-yellow-100 text-yellow-800',
  completed: 'bg-green-100 text-green-800',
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
      className={`card border-l-4 mb-3 ${
        isCurrent ? 'border-emerald-500 bg-emerald-50' : 'border-blue-500'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <div
              className={`${
                priorityBadgeMap[priority] || 'bg-gray-600'
              } text-white px-3 py-1 rounded-full font-bold`}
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
              <span className="px-3 py-1 rounded-full text-sm font-semibold bg-emerald-200 text-emerald-900">
                Current Patient
              </span>
            ) : null}
          </div>

          <p className="text-gray-800 font-semibold">{patientName}</p>
          <p className="text-gray-600 text-sm">{department}</p>
          <p className="text-gray-500 text-xs mt-1">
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
