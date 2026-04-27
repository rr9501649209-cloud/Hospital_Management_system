import React from 'react';
import { Link } from 'react-router-dom';

/**
 * UnauthorizedPage Component
 * 403 Forbidden - Access denied
 */
const UnauthorizedPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="text-9xl font-bold text-white mb-4">403</div>
        <h1 className="text-4xl font-bold text-white mb-2">Access Denied</h1>
        <p className="text-xl text-red-100 mb-8">
          You don't have permission to access this resource.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            to="/"
            className="bg-white text-red-600 px-8 py-3 rounded-lg font-bold hover:bg-red-50 transition"
          >
            Go to Dashboard
          </Link>
          <Link
            to="/login"
            className="bg-red-700 text-white px-8 py-3 rounded-lg font-bold hover:bg-red-800 transition"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
