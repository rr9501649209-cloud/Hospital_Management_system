const express = require('express');
const {
  register,
  login,
  getCurrentUser,
  logout,
} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * Authentication Routes
 */

// Public routes
/**
 * @route POST /api/auth/register
 * @desc Register a new user
 * @access Public
 * Body: { name, email, password, role }
 */
router.post('/register', register);

/**
 * @route POST /api/auth/login
 * @desc Login user
 * @access Public
 * Body: { email, password }
 */
router.post('/login', login);

// Protected routes (require JWT token)
/**
 * @route GET /api/auth/me
 * @desc Get current user profile
 * @access Private
 */
router.get('/me', authMiddleware, getCurrentUser);

/**
 * @route POST /api/auth/logout
 * @desc Logout user
 * @access Private
 */
router.post('/logout', authMiddleware, logout);

module.exports = router;
