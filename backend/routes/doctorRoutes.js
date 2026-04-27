const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const { registerDoctor } = require('../controllers/authController');
const {
  getDoctorQueue,
  callNextPatientForDoctor,
  completeConsultationForDoctor,
  removePatientForDoctor,
} = require('../controllers/queueController');

const router = express.Router();

/**
 * @route POST /api/doctor/register
 * @desc Register a doctor with department
 * @access Public
 */
router.post('/register', registerDoctor);

/**
 * @route GET /api/doctor/queue
 * @desc Get queue for doctor's department
 * @access Private (Doctor)
 */
router.get('/queue', authMiddleware, authorize('Doctor'), getDoctorQueue);

/**
 * @route POST /api/doctor/call-next
 * @desc Call next patient from doctor's department queue
 * @access Private (Doctor)
 */
router.post('/call-next', authMiddleware, authorize('Doctor'), callNextPatientForDoctor);

/**
 * @route POST /api/doctor/complete
 * @desc Complete current patient consultation
 * @access Private (Doctor)
 */
router.post('/complete', authMiddleware, authorize('Doctor'), completeConsultationForDoctor);

/**
 * @route POST /api/doctor/remove
 * @desc Remove patient from active queue
 * @access Private (Doctor)
 */
router.post('/remove', authMiddleware, authorize('Doctor'), removePatientForDoctor);

module.exports = router;
