import React from 'react';

/**
 * Error message banner.
 */
const ErrorAlert = ({ message, onDismiss }) => {
  if (!message) return null;

  return (
    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg flex justify-between items-center mb-4">
      <span>{message}</span>
      {onDismiss ? (
        <button onClick={onDismiss} className="text-red-700 hover:text-red-900 font-bold">
          x
        </button>
      ) : null}
    </div>
  );
};

export default ErrorAlert;
