import React, { useEffect } from 'react';

/**
 * Success message banner with optional auto-dismiss.
 */
const SuccessAlert = ({ message, onDismiss, autoDismissMs = 3000 }) => {
  useEffect(() => {
    if (message && autoDismissMs > 0 && onDismiss) {
      const timer = setTimeout(onDismiss, autoDismissMs);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [message, autoDismissMs, onDismiss]);

  if (!message) return null;

  return (
    <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg flex justify-between items-center mb-4">
      <span className="flex items-center gap-2">
        <span className="text-lg">OK</span>
        {message}
      </span>
      {onDismiss ? (
        <button onClick={onDismiss} className="text-green-700 hover:text-green-900 font-bold">
          x
        </button>
      ) : null}
    </div>
  );
};

export default SuccessAlert;
