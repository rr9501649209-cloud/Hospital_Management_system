import React from 'react';

/**
 * LoadingSpinner Component
 * Shows loading spinner during API calls
 */
const LoadingSpinner = ({ message = 'Loading...' }) => {
  return (
    <div className="flex flex-col justify-center items-center min-h-screen">
      <div className="loading-spinner"></div>
      <p className="mt-4 text-gray-700 font-semibold">{message}</p>
    </div>
  );
};

export default LoadingSpinner;
