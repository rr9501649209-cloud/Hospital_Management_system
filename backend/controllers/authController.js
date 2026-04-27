const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ErrorHandler, asyncHandler } = require('../utils/errorHandler');

/**
 * Generate JWT Token
 * @param {string} id - User ID
 * @returns {string} - JWT token
 */
const generateToken = (id, role, department = null) => {
  return jwt.sign(
    { id, role, department, accountType: 'user' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '1h' }
  );
};

/**
 * Register new user
 * POST /api/auth/register
 * 
 * @router POST /register
 * Body: { name, email, password, role }
 */
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, department } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedRole = role || 'Receptionist';
  const normalizedDepartment = department ? String(department).trim() : null;

  if (!name || !normalizedEmail || !password) {
    return next(new ErrorHandler('Please provide name, email, and password', 400));
  }

  if (String(password).length < 6) {
    return next(new ErrorHandler('Password must be at least 6 characters', 400));
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return next(new ErrorHandler('Email already registered', 400));
  }

  const validRoles = ['Admin', 'Doctor', 'Receptionist'];
  if (role && !validRoles.includes(role)) {
    return next(
      new ErrorHandler(
        'Invalid role provided. Allowed roles: Admin, Doctor, Receptionist',
        400
      )
    );
  }

  if (normalizedRole === 'Doctor' && !normalizedDepartment) {
    return next(new ErrorHandler('Department is required for doctor registration', 400));
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    role: normalizedRole,
    department: normalizedRole === 'Doctor' ? normalizedDepartment : undefined,
  });

  const token = generateToken(user._id, user.role, user.department);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    },
  });
});

/**
 * Login user
 * POST /api/auth/login
 * 
 * @router POST /login
 * Body: { email, password }
 */
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    return next(new ErrorHandler('Please provide email and password', 400));
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    return next(new ErrorHandler('Invalid email or password', 401));
  }

  if (!user.isActive) {
    return next(new ErrorHandler('Account is inactive. Contact administrator.', 403));
  }

  const isPasswordMatch = await user.matchPassword(password);
  if (!isPasswordMatch) {
    return next(new ErrorHandler('Invalid email or password', 401));
  }

  user.lastLogin = new Date();
  await user.save();

  const token = generateToken(user._id, user.role, user.department);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    },
  });
});

/**
 * Get current user profile
 * GET /api/auth/me
 */
const getCurrentUser = asyncHandler(async (req, res, next) => {
  if (req.user?.role === 'Patient') {
    return next(new ErrorHandler('Use /api/patient/profile for patient profile', 400));
  }

  const user = await User.findById(req.userId);

  if (!user) {
    return next(new ErrorHandler('User not found', 404));
  }

  res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  });
});

/**
 * Logout user (client-side action, but good practice to include)
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res, next) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * Register doctor
 * POST /api/doctor/register
 */
const registerDoctor = asyncHandler(async (req, res, next) => {
  const { name, email, password, department } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedDepartment = String(department || '').trim();

  if (!name || !normalizedEmail || !password || !normalizedDepartment) {
    return next(
      new ErrorHandler('Please provide name, email, password, and department', 400)
    );
  }

  if (String(password).length < 6) {
    return next(new ErrorHandler('Password must be at least 6 characters', 400));
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return next(new ErrorHandler('Email already registered', 400));
  }

  const doctor = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    role: 'Doctor',
    department: normalizedDepartment,
  });

  const token = generateToken(doctor._id, doctor.role, doctor.department);

  res.status(201).json({
    success: true,
    message: 'Doctor registered successfully',
    token,
    user: {
      id: doctor._id,
      name: doctor.name,
      email: doctor.email,
      role: doctor.role,
      department: doctor.department,
    },
  });
});

module.exports = {
  register,
  login,
  getCurrentUser,
  logout,
  registerDoctor,
  generateToken,
};
