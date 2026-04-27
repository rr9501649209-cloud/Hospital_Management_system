import React from 'react';
import { Link } from 'react-router-dom';

/**
 * NotFoundPage Component
 * 404 Page Not Found
 */
const NotFoundPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="text-9xl font-bold text-white mb-4">404</div>
        <h1 className="text-4xl font-bold text-white mb-2">Page Not Found</h1>
        <p className="text-xl text-purple-100 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            to="/"
            className="bg-white text-purple-600 px-8 py-3 rounded-lg font-bold hover:bg-purple-50 transition"
          >
            Go to Dashboard
          </Link>
          <Link
            to="/login"
            className="bg-purple-700 text-white px-8 py-3 rounded-lg font-bold hover:bg-purple-800 transition"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
