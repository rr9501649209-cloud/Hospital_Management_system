const Queue = require('../models/Queue');
const User = require('../models/User');
const { ErrorHandler, asyncHandler } = require('../utils/errorHandler');
const { estimateWaitTime, sortQueueByPriority } = require('../services/triageService');

const DEFAULT_AVG_CONSULTATION_MINUTES = 15;
const RESPONSE_TIMEOUT_MS = 2 * 60 * 1000;

let ioInstance = null;
const pendingNoShowTimers = new Map();

const setSocketServer = (io) => {
  ioInstance = io;
};

const toObjectIdString = (value) => {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (value._id) return String(value._id);
  return String(value);
};

const clearNoShowTimer = (queueId) => {
  const key = String(queueId);
  const timer = pendingNoShowTimers.get(key);
  if (timer) {
    clearTimeout(timer);
    pendingNoShowTimers.delete(key);
  }
};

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
    { $match: match },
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

const buildQueueListing = async (department, statusFilter = 'active') => {
  const query = { department };
  if (statusFilter && statusFilter !== 'active') {
    query.status = statusFilter;
  } else {
    query.status = { $in: ['waiting', 'in-progress'] };
  }

  const queueEntries = await Queue.find(query)
    .populate('patientId', 'name phoneNumber')
    .populate('assignedDoctor', 'name email role department')
    .lean();

  return sortQueueByPriority(queueEntries).map((item, index) => ({
    ...item,
    position: index + 1,
  }));
};

const getCurrentInProgress = (queue, doctorId = null) => {
  if (!Array.isArray(queue) || !queue.length) return null;
  const inProgressQueue = queue.filter((item) => item.status === 'in-progress');
  if (!inProgressQueue.length) return null;
  if (!doctorId) return inProgressQueue[0];

  return (
    inProgressQueue.find(
      (item) => toObjectIdString(item.assignedDoctor) === String(doctorId)
    ) || inProgressQueue[0]
  );
};

const emitPatientTurnAlerts = (departmentQueue) => {
  if (!ioInstance) return;

  departmentQueue.forEach((entry) => {
    const patientId = toObjectIdString(entry.patientId);
    if (!patientId) return;

    let alert = null;
    if (entry.status === 'in-progress') {
      alert = {
        type: 'called',
        message: `Token #${entry.tokenNumber} please proceed to consultation`,
      };
    } else if (entry.status === 'waiting' && entry.position === 1) {
      alert = {
        type: 'next',
        message: 'You are next',
      };
    } else if (entry.status === 'waiting' && entry.position <= 3) {
      alert = {
        type: 'near',
        message: 'Your turn is coming',
      };
    }

    if (alert) {
      ioInstance.to(`patient:${patientId}`).emit('patient:alert', {
        ...alert,
        tokenNumber: entry.tokenNumber,
        department: entry.department,
        position: entry.position,
        status: entry.status,
        timestamp: new Date(),
      });
    }
  });
};

const emitQueueUpdate = async (department, extra = {}) => {
  if (!ioInstance || !department) return;

  const queue = await buildQueueListing(department, 'active');
  const currentPatient = getCurrentInProgress(queue);

  ioInstance.to(`department:${department}`).emit('queue:update', {
    success: true,
    department,
    queue,
    totalPatients: queue.length,
    currentPatient,
    currentTokenNumber: currentPatient?.tokenNumber || null,
    ...extra,
    timestamp: new Date(),
  });

  emitPatientTurnAlerts(queue);
};

const resolveDoctor = async (userId) => {
  const doctor = await User.findById(userId).lean();
  if (!doctor || doctor.role !== 'Doctor') {
    throw new ErrorHandler('Doctor account not found', 404);
  }
  if (!doctor.department) {
    throw new ErrorHandler(
      'Doctor profile is missing department. Please update doctor profile.',
      400
    );
  }
  return doctor;
};

const pickNextWaitingEntry = async (department) => {
  const waitingEntries = await Queue.find({
    department,
    status: 'waiting',
  })
    .populate('patientId', 'name phoneNumber')
    .lean();

  if (!waitingEntries.length) return null;
  const [nextEntry] = sortQueueByPriority(waitingEntries);
  return nextEntry;
};

const startConsultation = async ({ queueId, doctorId }) => {
  const now = new Date();
  const responseDeadlineAt = new Date(now.getTime() + RESPONSE_TIMEOUT_MS);

  const updatedEntry = await Queue.findByIdAndUpdate(
    queueId,
    {
      $set: {
        status: 'in-progress',
        calledAt: now,
        responseDeadlineAt,
        assignedDoctor: doctorId || null,
      },
    },
    { new: true }
  )
    .populate('patientId', 'name phoneNumber')
    .populate('assignedDoctor', 'name email role department')
    .lean();

  return updatedEntry;
};

const scheduleNoShowTimeout = (queueEntry) => {
  if (!queueEntry || !queueEntry.responseDeadlineAt) return;

  const queueId = String(queueEntry._id);
  clearNoShowTimer(queueId);

  const delay = Math.max(
    new Date(queueEntry.responseDeadlineAt).getTime() - Date.now(),
    0
  );

  const timer = setTimeout(async () => {
    try {
      await handleResponseTimeout(queueId);
    } catch (error) {
      console.error('Auto no-show timer error:', error.message);
    }
  }, delay);

  pendingNoShowTimers.set(queueId, timer);
};

const autoMoveToNextPatient = async ({ department, doctorId }) => {
  const nextWaiting = await pickNextWaitingEntry(department);
  if (!nextWaiting) {
    return null;
  }

  const startedEntry = await startConsultation({
    queueId: nextWaiting._id,
    doctorId,
  });

  if (startedEntry) {
    scheduleNoShowTimeout(startedEntry);
  }

  return startedEntry;
};

const handleResponseTimeout = async (queueId) => {
  const queueEntry = await Queue.findById(queueId).lean();
  if (!queueEntry || queueEntry.status !== 'in-progress') {
    clearNoShowTimer(queueId);
    return null;
  }

  await Queue.findByIdAndUpdate(queueId, {
    $set: {
      status: 'no-show',
      notes: 'Auto no-show: patient did not respond within 2 minutes',
      completedAt: new Date(),
      responseDeadlineAt: null,
    },
  });

  clearNoShowTimer(queueId);

  const autoAdvancedPatient = await autoMoveToNextPatient({
    department: queueEntry.department,
    doctorId: queueEntry.assignedDoctor,
  });

  await emitQueueUpdate(queueEntry.department, {
    event: 'auto-no-show',
    previousQueueId: queueId,
    autoAdvancedPatient,
  });

  return { expiredQueueId: queueId, autoAdvancedPatient };
};

const processExpiredQueueEntries = async () => {
  const expiredEntries = await Queue.find({
    status: 'in-progress',
    responseDeadlineAt: { $ne: null, $lte: new Date() },
  })
    .select('_id')
    .lean();

  for (const entry of expiredEntries) {
    await handleResponseTimeout(entry._id);
  }
};

const buildDoctorQueuePayload = async ({ doctorId, department }) => {
  const queue = await buildQueueListing(department, 'active');
  const currentPatient = getCurrentInProgress(queue, doctorId);
  const avgConsultationTime = await getAverageConsultationTime(department);

  return {
    department,
    queue,
    totalPatients: queue.length,
    currentPatient,
    currentTokenNumber: currentPatient?.tokenNumber || null,
    averageConsultationTime: avgConsultationTime,
  };
};

const getDoctorQueue = asyncHandler(async (req, res, next) => {
  const doctor = await resolveDoctor(req.userId);
  const department = req.query.department || doctor.department;

  const payload = await buildDoctorQueuePayload({
    doctorId: doctor._id,
    department,
  });

  res.status(200).json({
    success: true,
    doctor: {
      id: doctor._id,
      name: doctor.name,
      department: doctor.department,
    },
    ...payload,
  });
});

const executeCallNext = async ({ doctorId, department, strictSingleActiveDoctor = true }) => {
  if (!department) {
    throw new ErrorHandler('department is required', 400);
  }

  const activeConsultation = await Queue.findOne({
    department,
    status: 'in-progress',
    ...(strictSingleActiveDoctor ? { assignedDoctor: doctorId } : {}),
  })
    .populate('patientId', 'name phoneNumber')
    .populate('assignedDoctor', 'name email role department')
    .lean();

  if (activeConsultation) {
    return {
      alreadyInProgress: true,
      patient: activeConsultation,
    };
  }

  const nextWaiting = await pickNextWaitingEntry(department);
  if (!nextWaiting) {
    return {
      alreadyInProgress: false,
      patient: null,
    };
  }

  const startedEntry = await startConsultation({
    queueId: nextWaiting._id,
    doctorId,
  });

  if (startedEntry) {
    scheduleNoShowTimeout(startedEntry);
  }

  return {
    alreadyInProgress: false,
    patient: startedEntry,
  };
};

const callNextPatientForDoctor = asyncHandler(async (req, res, next) => {
  const doctor = await resolveDoctor(req.userId);
  const department = req.body.department || doctor.department;

  const callResult = await executeCallNext({
    doctorId: doctor._id,
    department,
    strictSingleActiveDoctor: true,
  });

  await emitQueueUpdate(department, {
    event: 'doctor-call-next',
    doctorId: doctor._id,
  });

  if (callResult.patient === null) {
    const payload = await buildDoctorQueuePayload({
      doctorId: doctor._id,
      department,
    });

    return res.status(200).json({
      success: true,
      message: 'No patients waiting in queue',
      patient: null,
      ...payload,
    });
  }

  const patientName =
    callResult.patient.patientId?.name || callResult.patient.patientDetails?.name;

  const payload = await buildDoctorQueuePayload({
    doctorId: doctor._id,
    department,
  });

  res.status(200).json({
    success: true,
    message: callResult.alreadyInProgress
      ? 'Current patient is still in progress'
      : 'Next patient called',
    patient: {
      queueId: callResult.patient._id,
      patientId: toObjectIdString(callResult.patient.patientId),
      patientName,
      tokenNumber: callResult.patient.tokenNumber,
      priority: callResult.patient.priority,
      department: callResult.patient.department,
      status: callResult.patient.status,
      calledAt: callResult.patient.calledAt,
      responseDeadlineAt: callResult.patient.responseDeadlineAt,
    },
    ...payload,
  });
});

const completeConsultationForDoctor = asyncHandler(async (req, res, next) => {
  const doctor = await resolveDoctor(req.userId);
  const { queueId, notes } = req.body;

  if (!queueId) {
    return next(new ErrorHandler('queueId is required', 400));
  }

  const queueEntry = await Queue.findById(queueId);
  if (!queueEntry) {
    return next(new ErrorHandler('Queue entry not found', 404));
  }

  if (queueEntry.status !== 'in-progress') {
    return next(new ErrorHandler('Only in-progress consultations can be completed', 400));
  }

  if (
    queueEntry.assignedDoctor &&
    queueEntry.assignedDoctor.toString() !== String(doctor._id)
  ) {
    return next(new ErrorHandler('This consultation is assigned to another doctor', 403));
  }

  queueEntry.status = 'completed';
  queueEntry.completedAt = new Date();
  queueEntry.responseDeadlineAt = null;
  if (notes) queueEntry.notes = notes;
  await queueEntry.save();

  clearNoShowTimer(queueEntry._id);

  const autoAdvancedPatient = await autoMoveToNextPatient({
    department: queueEntry.department,
    doctorId: doctor._id,
  });

  await emitQueueUpdate(queueEntry.department, {
    event: 'doctor-complete',
    queueId: queueEntry._id,
    autoAdvancedPatient,
  });

  const durationMinutes = queueEntry.calledAt
    ? Math.max(Math.round((queueEntry.completedAt - queueEntry.calledAt) / 60000), 0)
    : 0;

  const payload = await buildDoctorQueuePayload({
    doctorId: doctor._id,
    department: queueEntry.department,
  });

  res.status(200).json({
    success: true,
    message: 'Consultation completed',
    consultation: {
      queueId: queueEntry._id,
      patientId: queueEntry.patientId,
      tokenNumber: queueEntry.tokenNumber,
      duration: durationMinutes,
      durationLabel: `${durationMinutes} minutes`,
      completedAt: queueEntry.completedAt,
      notes: queueEntry.notes || '',
    },
    autoAdvancedPatient,
    ...payload,
  });
});

const removePatientForDoctor = asyncHandler(async (req, res, next) => {
  const doctor = await resolveDoctor(req.userId);
  const { queueId, reason } = req.body;

  if (!queueId) {
    return next(new ErrorHandler('queueId is required', 400));
  }

  const queueEntry = await Queue.findById(queueId);
  if (!queueEntry) {
    return next(new ErrorHandler('Queue entry not found', 404));
  }

  if (
    queueEntry.status === 'in-progress' &&
    queueEntry.assignedDoctor &&
    queueEntry.assignedDoctor.toString() !== String(doctor._id)
  ) {
    return next(new ErrorHandler('This consultation is assigned to another doctor', 403));
  }

  const wasInProgress = queueEntry.status === 'in-progress';

  queueEntry.status = wasInProgress ? 'no-show' : 'cancelled';
  queueEntry.responseDeadlineAt = null;
  queueEntry.completedAt = new Date();
  queueEntry.notes = reason || (wasInProgress ? 'Marked no-show by doctor' : 'Removed by doctor');
  await queueEntry.save();

  clearNoShowTimer(queueEntry._id);

  let autoAdvancedPatient = null;
  if (wasInProgress) {
    autoAdvancedPatient = await autoMoveToNextPatient({
      department: queueEntry.department,
      doctorId: doctor._id,
    });
  }

  await emitQueueUpdate(queueEntry.department, {
    event: 'doctor-remove',
    queueId: queueEntry._id,
    autoAdvancedPatient,
  });

  const payload = await buildDoctorQueuePayload({
    doctorId: doctor._id,
    department: queueEntry.department,
  });

  res.status(200).json({
    success: true,
    message: 'Patient removed from active queue',
    queue: {
      queueId: queueEntry._id,
      tokenNumber: queueEntry.tokenNumber,
      status: queueEntry.status,
      notes: queueEntry.notes,
    },
    autoAdvancedPatient,
    ...payload,
  });
});

/**
 * GET /api/queue/department/:department
 */
const getQueueByDepartment = asyncHandler(async (req, res) => {
  const { department } = req.params;
  const status = req.query.status || 'active';

  const queue = await buildQueueListing(department, status);
  const currentPatient = getCurrentInProgress(queue);

  res.status(200).json({
    success: true,
    department,
    status,
    count: queue.length,
    queue,
    currentPatient,
    currentTokenNumber: currentPatient?.tokenNumber || null,
  });
});

/**
 * POST /api/queue/call-next
 */
const callNextPatient = asyncHandler(async (req, res, next) => {
  if (req.user?.role === 'Doctor') {
    req.body.department = req.body.department || undefined;
    return callNextPatientForDoctor(req, res, next);
  }

  const { department, doctorId } = req.body;
  if (!department) {
    return next(new ErrorHandler('department is required', 400));
  }

  const callResult = await executeCallNext({
    doctorId: doctorId || req.userId || null,
    department,
    strictSingleActiveDoctor: false,
  });

  await emitQueueUpdate(department, {
    event: 'queue-call-next',
    actorRole: req.user?.role || 'Unknown',
  });

  if (!callResult.patient) {
    return res.status(200).json({
      success: true,
      message: 'No patients waiting in queue',
      patient: null,
    });
  }

  res.status(200).json({
    success: true,
    message: callResult.alreadyInProgress
      ? 'Current patient is still in progress'
      : 'Next patient called',
    patient: {
      queueId: callResult.patient._id,
      patientId: toObjectIdString(callResult.patient.patientId),
      patientName:
        callResult.patient.patientId?.name || callResult.patient.patientDetails?.name,
      tokenNumber: callResult.patient.tokenNumber,
      priority: callResult.patient.priority,
      department: callResult.patient.department,
      status: callResult.patient.status,
      calledAt: callResult.patient.calledAt,
      responseDeadlineAt: callResult.patient.responseDeadlineAt,
    },
  });
});

/**
 * POST /api/queue/complete
 */
const completeConsultation = asyncHandler(async (req, res, next) => {
  if (req.user?.role === 'Doctor') {
    return completeConsultationForDoctor(req, res, next);
  }

  const { queueId, notes } = req.body;
  if (!queueId) {
    return next(new ErrorHandler('queueId is required', 400));
  }

  const queueEntry = await Queue.findById(queueId);
  if (!queueEntry) {
    return next(new ErrorHandler('Queue entry not found', 404));
  }
  if (queueEntry.status !== 'in-progress') {
    return next(new ErrorHandler('Only in-progress consultations can be completed', 400));
  }

  queueEntry.status = 'completed';
  queueEntry.completedAt = new Date();
  queueEntry.responseDeadlineAt = null;
  if (notes) queueEntry.notes = notes;
  await queueEntry.save();

  clearNoShowTimer(queueEntry._id);

  await emitQueueUpdate(queueEntry.department, {
    event: 'queue-complete',
    queueId: queueEntry._id,
  });

  const durationMinutes = queueEntry.calledAt
    ? Math.max(Math.round((queueEntry.completedAt - queueEntry.calledAt) / 60000), 0)
    : 0;

  res.status(200).json({
    success: true,
    message: 'Consultation completed',
    consultation: {
      queueId: queueEntry._id,
      patientId: queueEntry.patientId,
      tokenNumber: queueEntry.tokenNumber,
      duration: durationMinutes,
      durationLabel: `${durationMinutes} minutes`,
      completedAt: queueEntry.completedAt,
      notes: queueEntry.notes || '',
    },
  });
});

/**
 * GET /api/queue/position/:queueId
 */
const getPatientQueuePosition = asyncHandler(async (req, res, next) => {
  const { queueId } = req.params;
  const queueEntry = await Queue.findById(queueId).lean();

  if (!queueEntry) {
    return next(new ErrorHandler('Queue entry not found', 404));
  }

  const activeQueue = await Queue.find({
    department: queueEntry.department,
    status: { $in: ['waiting', 'in-progress'] },
  }).lean();

  const sortedQueue = sortQueueByPriority(activeQueue);
  const index = sortedQueue.findIndex((item) => item._id.toString() === queueId);
  const position = index >= 0 ? index + 1 : null;
  const queueAhead = Math.max((position || 1) - 1, 0);
  const avgConsultationTime = await getAverageConsultationTime(queueEntry.department);
  const estimatedWaitMinutes = estimateWaitTime(queueAhead, avgConsultationTime);
  const currentInProgress = sortedQueue.find((item) => item.status === 'in-progress');

  res.status(200).json({
    success: true,
    queue: {
      queueId: queueEntry._id,
      tokenNumber: queueEntry.tokenNumber,
      department: queueEntry.department,
      status: queueEntry.status,
      priority: queueEntry.priority,
      position,
      queueAhead,
      currentTokenNumber: currentInProgress?.tokenNumber || null,
      averageConsultationTime: avgConsultationTime,
      estimatedWaitTime: estimatedWaitMinutes,
      estimatedWaitTimeLabel: `${estimatedWaitMinutes} minutes`,
    },
  });
});

/**
 * GET /api/queue/wait-time/:patientId
 * waitTime = queueLength x averageConsultationTime
 */
const getWaitTime = asyncHandler(async (req, res, next) => {
  const { patientId } = req.params;

  const queueEntry = await Queue.findOne({
    patientId,
    status: { $in: ['waiting', 'in-progress'] },
  }).lean();

  if (!queueEntry) {
    return next(new ErrorHandler('No active queue entry found for patient', 404));
  }

  const activeQueue = await Queue.find({
    department: queueEntry.department,
    status: { $in: ['waiting', 'in-progress'] },
  }).lean();
  const sortedQueue = sortQueueByPriority(activeQueue);
  const index = sortedQueue.findIndex(
    (item) => item._id.toString() === queueEntry._id.toString()
  );
  const position = index >= 0 ? index + 1 : null;
  const queueLength = Math.max((position || 1) - 1, 0);
  const averageConsultationTime = await getAverageConsultationTime(queueEntry.department);
  const waitTime = estimateWaitTime(queueLength, averageConsultationTime);
  const currentInProgress = sortedQueue.find((item) => item.status === 'in-progress');

  res.status(200).json({
    success: true,
    formula: 'waitTime = queueLength * averageConsultationTime',
    data: {
      patientId,
      queueId: queueEntry._id,
      tokenNumber: queueEntry.tokenNumber,
      department: queueEntry.department,
      status: queueEntry.status,
      priority: queueEntry.priority,
      position,
      queueLength,
      currentTokenNumber: currentInProgress?.tokenNumber || null,
      averageConsultationTime,
      waitTime,
      waitTimeLabel: `${waitTime} minutes`,
      alert:
        position === 1
          ? 'You are next'
          : position && position <= 3
          ? 'Your turn is coming'
          : null,
    },
  });
});

/**
 * POST /api/queue/no-show
 */
const markNoShow = asyncHandler(async (req, res, next) => {
  const { queueId, reason } = req.body;
  if (!queueId) {
    return next(new ErrorHandler('queueId is required', 400));
  }

  const queueEntry = await Queue.findById(queueId);
  if (!queueEntry) {
    return next(new ErrorHandler('Queue entry not found', 404));
  }

  queueEntry.status = 'no-show';
  queueEntry.notes = reason || 'No show';
  queueEntry.completedAt = new Date();
  queueEntry.responseDeadlineAt = null;
  await queueEntry.save();

  clearNoShowTimer(queueId);

  await emitQueueUpdate(queueEntry.department, {
    event: 'manual-no-show',
    queueId,
  });

  res.status(200).json({
    success: true,
    message: 'Patient marked as no-show',
    queue: {
      queueId: queueEntry._id,
      tokenNumber: queueEntry.tokenNumber,
      status: queueEntry.status,
      notes: queueEntry.notes,
    },
  });
});

/**
 * GET /api/queue/stats/:department
 */
const getDepartmentStats = asyncHandler(async (req, res) => {
  const { department } = req.params;
  const [totalPatients, waitingPatients, inProgressPatients, completedPatients, noShowPatients] =
    await Promise.all([
      Queue.countDocuments({ department }),
      Queue.countDocuments({ department, status: 'waiting' }),
      Queue.countDocuments({ department, status: 'in-progress' }),
      Queue.countDocuments({ department, status: 'completed' }),
      Queue.countDocuments({ department, status: 'no-show' }),
    ]);

  const avgConsultationTime = await getAverageConsultationTime(department);

  res.status(200).json({
    success: true,
    department,
    statistics: {
      totalPatients,
      waitingPatients,
      inProgressPatients,
      completedPatients,
      noShowPatients,
      averageConsultationTime: avgConsultationTime,
      averageConsultationTimeLabel: `${avgConsultationTime} minutes`,
    },
  });
});

/**
 * GET /api/queue/stats
 */
const getOverallStats = asyncHandler(async (req, res) => {
  const [totalPatients, waitingPatients, inProgressPatients, completedPatients, noShowPatients] =
    await Promise.all([
      Queue.countDocuments(),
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
      totalPatients,
      waitingPatients,
      inProgressPatients,
      completedPatients,
      noShowPatients,
      averageConsultationTime,
      averageConsultationTimeLabel: `${averageConsultationTime} minutes`,
      departmentStats,
    },
  });
});

module.exports = {
  setSocketServer,
  processExpiredQueueEntries,
  getQueueByDepartment,
  getDoctorQueue,
  callNextPatient,
  callNextPatientForDoctor,
  completeConsultation,
  completeConsultationForDoctor,
  removePatientForDoctor,
  getPatientQueuePosition,
  getWaitTime,
  markNoShow,
  getDepartmentStats,
  getOverallStats,
};
