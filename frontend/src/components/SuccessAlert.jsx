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
    <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-blue-800 shadow-sm">
      <span className="flex items-center gap-2 font-medium">
        <span className="text-sm font-bold">OK</span>
        {message}
      </span>
      {onDismiss ? (
        <button onClick={onDismiss} className="font-bold text-blue-700 hover:text-blue-950">
          x
        </button>
      ) : null}
    </div>
  );
};

export default SuccessAlert;
