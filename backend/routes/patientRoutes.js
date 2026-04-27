const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const {
  patientRegister,
  registerPatient,
  addPatientToQueue,
  getPatientDetails,
  getPatientProfile,
  updatePatientVitals,
  selfRegisterPatient,
  patientLogin,
  getLoggedInPatientProfile,
} = require('../controllers/patientController');

const router = express.Router();

/**
 * Patient Routes
 * Prefix: /api/patient
 */

/**
 * @route POST /api/patient/register
 * @desc Patient self-registration and queue assignment
 * @access Public
 */
/**
 * @route POST /api/patient/self-register
 * @desc Public patient self-registration for legacy or no-password flows
 * @access Public
 */
router.post('/register', patientRegister);
router.post('/login', patientLogin);
router.post('/self-register', selfRegisterPatient);

router.post(
  '/staff-register',
  authMiddleware,
  authorize('Receptionist', 'Admin'),
  registerPatient
);

/**
 * @route POST /api/patient/add-to-queue
 * @desc Add patient to queue
 * @access Private (Receptionist, Admin)
 */
router.post(
  '/add-to-queue',
  authMiddleware,
  authorize('Receptionist', 'Admin'),
  addPatientToQueue
);

/**
 * @route GET /api/patient/:patientId
 * @desc Get patient details
 * @access Private (All authenticated users)
 */
router.get('/profile', authMiddleware, authorize('Patient'), getLoggedInPatientProfile);
router.get(
  '/profile/:patientId',
  authMiddleware,
  authorize('Admin', 'Doctor', 'Receptionist'),
  getPatientProfile
);
router.get('/:patientId', authMiddleware, getPatientDetails);

/**
 * @route PUT /api/patient/:patientId/vitals
 * @desc Update patient vitals
 * @access Private (Doctor, Admin)
 */
router.put(
  '/:patientId/vitals',
  authMiddleware,
  authorize('Doctor', 'Admin'),
  updatePatientVitals
);

module.exports = router;
