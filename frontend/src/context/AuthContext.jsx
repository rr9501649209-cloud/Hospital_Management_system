import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

/**
 * Auth Context for managing authentication state globally
 * Stores user info, token, and provides login/logout functions
 */
const AuthContext = createContext();

const decodeToken = (token) => {
  if (!token) return null;

  try {
    const base64Payload = token.split('.')[1];
    const normalized = base64Payload.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(normalized)
        .split('')
        .map((char) => `%${('00' + char.charCodeAt(0).toString(16)).slice(-2)}`)
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [error, setError] = useState(null);

  // Check if user is authenticated
  const isAuthenticated = !!token;

  /**
   * Login function
   * @param {object} credentials - { email, contact, password }
   */
  const login = async (credentials) => {
    setIsLoading(true);
    setError(null);

    try {
      let data = null;
      const identifier = String(
        credentials.contact || credentials.identifier || credentials.email || ''
      ).trim();
      const password = credentials.password;

      if (!identifier || !password) {
        throw new Error('Contact/email and password are required');
      }

      const isLikelyContact = !identifier.includes('@');

      if (isLikelyContact) {
        data = await api.patient.login({ contact: identifier, password });
      } else {
        try {
          data = await api.auth.login({ email: identifier, password });
        } catch (staffLoginError) {
          // If staff login fails, fallback to patient email login.
          data = await api.patient.login({ email: identifier, password });
        }
      }

      if (data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
      }

      if (data.user) {
        setUser(data.user);
      } else if (data.token) {
        setUser(decodeToken(data.token));
      }

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Register function
   * @param {object} userData - { name, email, password, role }
   */
  const register = async (userData) => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await api.auth.register(userData);

      if (data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
      }

      if (data.user) {
        setUser(data.user);
      } else if (data.token) {
        setUser(decodeToken(data.token));
      }

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Logout function
   */
  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setError(null);
  };

  /**
   * Get current user
   */
  const getCurrentUser = async () => {
    if (!token) return null;

    const decoded = decodeToken(token);
    const role = decoded?.role;

    try {
      if (String(role || '').toLowerCase() === 'patient') {
        const profileData = await api.patient.getProfile();
        if (profileData && profileData.patient) {
          const userData = {
            id: profileData.patient.id || decoded.id,
            role: 'Patient',
            name: profileData.patient.name,
            email: profileData.patient.email,
            contact: profileData.patient.phoneNumber,
          };
          setUser(userData);
          return userData;
        }
      } else {
        const data = await api.auth.getCurrentUser();
        if (data.user) {
          setUser(data.user);
          return data.user;
        }
      }

      if (decoded) {
        setUser(decoded);
        return decoded;
      }

      logout();
      return null;
    } catch (err) {
      logout();
      return null;
    }
  };

  // Load user on mount if token exists
  useEffect(() => {
    const initializeAuth = async () => {
      if (token && !user) {
        setIsLoading(true);
        await getCurrentUser();
        setIsLoading(false);
      }
      setIsAuthReady(true);
    };

    initializeAuth();
  }, [token]);

  const value = {
    user,
    token,
    isAuthenticated,
    isLoading,
    isAuthReady,
    error,
    login,
    register,
    logout,
    getCurrentUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Custom hook to use AuthContext
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;
