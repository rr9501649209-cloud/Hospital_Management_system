const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const { ErrorHandler, asyncHandler } = require('../utils/errorHandler');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Queue = require('../models/Queue');
const {
  PRIORITIES,
  assignPriority,
  estimateWaitTime,
  normalizePriority,
  normalizeSymptoms,
} = require('../services/triageService');

const router = express.Router();
const DEFAULT_AVG_CONSULTATION_MINUTES = 15;

const getAverageConsultationTime = async (department) => {
  const match = {
    status: 'completed',
    calledAt: { $ne: null },
    completedAt: { $ne: null },
  };
  if (department) {
    match.department = department;
  }

  const [stats] = await Queue.aggregate([
    {
      $match: match,
    },
    {
      $project: {
        durationMinutes: {
          $divide: [{ $subtract: ['$completedAt', '$calledAt'] }, 60000],
        },
      },
    },
    {
      $group: {
        _id: null,
        avgDuration: { $avg: '$durationMinutes' },
      },
    },
  ]);

  if (!stats?.avgDuration || stats.avgDuration <= 0) {
    return DEFAULT_AVG_CONSULTATION_MINUTES;
  }

  return Math.max(Math.round(stats.avgDuration), 1);
};

/**
 * @route GET /api/admin/dashboard
 * @desc Admin dashboard - Only accessible to Admins
 * @access Private (Admin only)
 */
router.get(
  '/admin/dashboard',
  authMiddleware,
  authorize('Admin'),
  asyncHandler(async (req, res) => {
    const totalDoctors = await User.countDocuments({ role: 'Doctor' });
    const totalPatients = await Patient.countDocuments();
    const totalQueues = await Queue.countDocuments();

    res.status(200).json({
      success: true,
      message: 'Welcome to Admin Dashboard',
      user: req.user,
      data: {
        totalDoctors,
        totalPatients,
        totalQueues,
      },
    });
  })
);

/**
 * @route GET /api/admin/users
 * @desc Get list of doctors and staff
 * @access Private (Admin only)
 */
router.get(
  '/admin/users',
  authMiddleware,
  authorize('Admin'),
  asyncHandler(async (req, res) => {
    const doctors = await User.find({ role: 'Doctor' }).select('-password');
    const receptionists = await User.find({ role: 'Receptionist' }).select('-password');

    res.status(200).json({
      success: true,
      doctors,
      receptionists,
    });
  })
);

/**
 * @route GET /api/admin/stats
 * @desc Get application statistics for admin
 * @access Private (Admin only)
 */
router.get(
  '/admin/stats',
  authMiddleware,
  authorize('Admin'),
  asyncHandler(async (req, res) => {
    const [totalDoctors, totalPatients, waiting, inProgress, completed, noShow] =
      await Promise.all([
        User.countDocuments({ role: 'Doctor' }),
        Patient.countDocuments(),
        Queue.countDocuments({ status: 'waiting' }),
        Queue.countDocuments({ status: 'in-progress' }),
        Queue.countDocuments({ status: 'completed' }),
        Queue.countDocuments({ status: 'no-show' }),
      ]);

    const averageConsultationTime = await getAverageConsultationTime();
    const departmentStats = await Queue.aggregate([
      {
        $group: {
          _id: '$department',
          total: { $sum: 1 },
          waiting: { $sum: { $cond: [{ $eq: ['$status', 'waiting'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          noShow: { $sum: { $cond: [{ $eq: ['$status', 'no-show'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalDoctors,
        totalPatients,
        waiting,
        inProgress,
        completed,
        noShow,
        averageConsultationTime,
        averageConsultationTimeLabel: `${averageConsultationTime} minutes`,
        departmentStats,
      },
    });
  })
);

/**
 * @route POST /api/receptionist/register-patient
 * @desc Register patient and add to queue - Only accessible to Receptionists
 * @access Private (Receptionist only)
 */
router.post(
  '/receptionist/register-patient',
  authMiddleware,
  authorize('Receptionist', 'Admin'),
  asyncHandler(async (req, res, next) => {
    const {
      name,
      email,
      phoneNumber,
      phone,
      contact,
      dateOfBirth,
      age,
      gender,
      address,
      department,
      symptoms,
      priority,
      allergies,
      medicalHistory,
      chief_complaint,
    } = req.body;

    const resolvedPhoneNumber = phoneNumber || phone || contact;
    const resolvedDateOfBirth =
      dateOfBirth || calculateBirthDateFromAge(age) || null;
    const resolvedSymptoms = normalizeSymptoms(symptoms || chief_complaint);

    if (
      !name ||
      !resolvedPhoneNumber ||
      !resolvedDateOfBirth ||
      !gender ||
      !department ||
      !resolvedSymptoms.length
    ) {
      return next(
        new ErrorHandler(
          'Please provide all required details: name, contact, age/dateOfBirth, gender, department, and symptoms.',
          400
        )
      );
    }

    const existingPatient = await Patient.findOne({ phoneNumber: resolvedPhoneNumber });
    if (existingPatient) {
      return next(new ErrorHandler('A patient with this contact already exists', 400));
    }

    const resolvedPriority = PRIORITIES.includes(priority)
      ? priority
      : assignPriority(resolvedSymptoms, {});

    const patient = await Patient.create({
      name,
      email,
      phoneNumber: resolvedPhoneNumber,
      dateOfBirth: resolvedDateOfBirth,
      gender,
      address,
      department,
      priority: normalizePriority(resolvedPriority, 'Normal'),
      symptoms: resolvedSymptoms,
      allergies: allergies || [],
      medicalHistory: medicalHistory || [],
      registeredBy: req.userId,
    });

    const lastQueue = await Queue.findOne().sort({ tokenNumber: -1 });
    const tokenNumber = (lastQueue?.tokenNumber || 0) + 1;
    const queueLength = await Queue.countDocuments({
      department,
      status: { $in: ['waiting', 'in-progress'] },
    });
    const avgConsultationTime = await getAverageConsultationTime(department);
    const estimatedWaitTime = estimateWaitTime(queueLength, avgConsultationTime);

    const queueEntry = await Queue.create({
      patientId: patient._id,
      patientDetails: {
        name: patient.name,
        phoneNumber: patient.phoneNumber,
      },
      department,
      priority: normalizePriority(resolvedPriority, 'Normal'),
      tokenNumber,
      estimatedWaitTime,
      notes: chief_complaint || 'Registered by receptionist',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`department:${department}`).emit('queue:update', {
        success: true,
        event: 'patient-registered',
        department,
        queueId: queueEntry._id,
        tokenNumber: queueEntry.tokenNumber,
        timestamp: new Date(),
      });
    }

    res.status(201).json({
      success: true,
      message: 'Patient registered and added to queue successfully',
      patient: {
        id: patient._id,
        patientId: patient.patientId,
        name: patient.name,
        phoneNumber: patient.phoneNumber,
        dateOfBirth: patient.dateOfBirth,
        gender: patient.gender,
        department: patient.department,
        priority: patient.priority,
      },
      queue: {
        queueId: queueEntry._id,
        tokenNumber: queueEntry.tokenNumber,
        department: queueEntry.department,
        priority: queueEntry.priority,
        queueLength,
        averageConsultationTime: avgConsultationTime,
        estimatedWaitTime,
        estimatedWaitTimeLabel: `${estimatedWaitTime} minutes`,
      },
    });
  })
);

/**
 * @route GET /api/protected/profile
 * @desc Get user profile - Accessible to all authenticated users
 * @access Private (All authenticated users)
 */
router.get(
  '/protected/profile',
  authMiddleware,
  asyncHandler(async (req, res) => {
    res.status(200).json({
      success: true,
      message: 'User Profile',
      user: req.user,
    });
  })
);

/**
 * @route GET /api/protected/health
 * @desc Health check for authenticated users
 * @access Private
 */
router.get(
  '/protected/health',
  authMiddleware,
  asyncHandler(async (req, res) => {
    res.status(200).json({
      success: true,
      message: 'You are authenticated',
      user: req.user,
      timestamp: new Date(),
    });
  })
);

function calculateBirthDateFromAge(age) {
  const years = Number(age);
  if (!years || years <= 0) return null;
  const birthDate = new Date();
  birthDate.setFullYear(birthDate.getFullYear() - years);
  return birthDate;
}

module.exports = router;
