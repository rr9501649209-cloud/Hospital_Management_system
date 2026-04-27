import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const normalizeRole = (role) =>
  String(role || '').toLowerCase().replace(/\s+/g, '');

/**
 * ProtectedRoute Component
 * Checks if user is authenticated and has required role
 * Redirects to login if not authenticated
 * Redirects to unauthorized if wrong role
 */
const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isAuthenticated, user, isLoading, isAuthReady } = useAuth();

  if (!isAuthReady || isLoading) {
    return <LoadingSpinner message="Checking access..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole) {
    const required = normalizeRole(requiredRole);
    const actual = normalizeRole(user?.role);
    if (required !== actual) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
