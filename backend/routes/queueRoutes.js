const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const {
  getQueueByDepartment,
  callNextPatient,
  completeConsultation,
  getPatientQueuePosition,
  getWaitTime,
  markNoShow,
  getDepartmentStats,
  getOverallStats,
} = require('../controllers/queueController');

const router = express.Router();

/**
 * Queue Routes
 * Prefix: /api/queue
 */

/**
 * @route GET /api/queue/department/:department
 * @desc Get queue by department
 * @access Private (Doctor, Receptionist, Admin)
 * @query status - Optional: waiting, in-progress, completed (defaults to waiting & in-progress)
 */
router.get(
  '/department/:department',
  authMiddleware,
  authorize('Doctor', 'Receptionist', 'Admin'),
  getQueueByDepartment
);

/**
 * @route POST /api/queue/call-next
 * @desc Call next patient in queue
 * @access Private (Doctor, Admin)
 * Body: { department }
 */
router.post(
  '/call-next',
  authMiddleware,
  authorize('Doctor', 'Admin'),
  callNextPatient
);

/**
 * @route POST /api/queue/complete
 * @desc Complete patient consultation
 * @access Private (Doctor, Admin)
 * Body: { queueId, notes (optional) }
 */
router.post(
  '/complete',
  authMiddleware,
  authorize('Doctor', 'Admin'),
  completeConsultation
);

/**
 * @route GET /api/queue/position/:queueId
 * @desc Get patient position in queue
 * @access Private (All authenticated)
 */
router.get(
  '/position/:queueId',
  authMiddleware,
  getPatientQueuePosition
);

router.get(
  '/wait-time/:patientId',
  authMiddleware,
  getWaitTime
);

/**
 * @route POST /api/queue/no-show
 * @desc Mark patient as no-show
 * @access Private (Doctor, Receptionist, Admin)
 * Body: { queueId, reason (optional) }
 */
router.post(
  '/no-show',
  authMiddleware,
  authorize('Doctor', 'Receptionist', 'Admin'),
  markNoShow
);

/**
 * @route GET /api/queue/stats/:department
 * @desc Get department statistics
 * @access Private (Doctor, Admin)
 */
router.get(
  '/stats/:department',
  authMiddleware,
  authorize('Doctor', 'Admin'),
  getDepartmentStats
);

router.get(
  '/stats',
  authMiddleware,
  authorize('Doctor', 'Admin'),
  getOverallStats
);

module.exports = router;
