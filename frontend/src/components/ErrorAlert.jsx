import React from 'react';

/**
 * Error message banner.
 */
const ErrorAlert = ({ message, onDismiss }) => {
  if (!message) return null;

  return (
    <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 shadow-sm">
      <span className="font-medium">{message}</span>
      {onDismiss ? (
        <button onClick={onDismiss} className="font-bold text-rose-700 hover:text-rose-950">
          x
        </button>
      ) : null}
    </div>
  );
};

export default ErrorAlert;
