const jwt = require('jsonwebtoken');
const Patient = require('../models/Patient');
const Queue = require('../models/Queue');
const { ErrorHandler, asyncHandler } = require('../utils/errorHandler');
const {
  PRIORITIES,
  assignPriority,
  estimateWaitTime,
  normalizePriority,
  normalizeSymptoms,
  sortQueueByPriority,
} = require('../services/triageService');

const DEFAULT_AVG_CONSULTATION_MINUTES = 15;

const emitQueueUpdateEvent = (req, department, event, payload = {}) => {
  const io = req.app?.get('io');
  if (!io || !department) return;

  io.to(`department:${department}`).emit('queue:update', {
    department,
    event,
    ...payload,
    timestamp: new Date(),
  });
};

const calculateBirthDateFromAge = (age) => {
  const years = Number(age);
  if (!years || years <= 0) return null;
  const birthDate = new Date();
  birthDate.setFullYear(birthDate.getFullYear() - years);
  return birthDate;
};

const resolveDateOfBirth = (dateOfBirth, age) => {
  if (dateOfBirth) {
    const parsed = new Date(dateOfBirth);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return calculateBirthDateFromAge(age);
};

const resolveContact = (payload = {}) => {
  return (
    payload.contact ||
    payload.phone ||
    payload.phoneNumber ||
    payload.mobile ||
    ''
  )
    .toString()
    .trim();
};

const resolveArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const validateDepartment = (department) => {
  const allowedDepartments = [
    'OPD',
    'Lab',
    'Pharmacy',
    'General',
    'Cardiology',
    'Neurology',
    'Orthopedics',
    'Pediatrics',
    'Emergency',
    'ICU',
    'Surgery',
  ];
  return allowedDepartments.includes(department);
};

const getAverageConsultationTime = async (department) => {
  const [stats] = await Queue.aggregate([
    {
      $match: {
        department,
        status: 'completed',
        calledAt: { $ne: null },
        completedAt: { $ne: null },
      },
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

const getQueueMetrics = async (queueEntry) => {
  if (!queueEntry) return null;

  const activeDepartmentQueue = await Queue.find({
    department: queueEntry.department,
    status: { $in: ['waiting', 'in-progress'] },
  }).lean();

  const sortedQueue = sortQueueByPriority(activeDepartmentQueue);
  const index = sortedQueue.findIndex(
    (item) => item._id.toString() === queueEntry._id.toString()
  );

  const position = index >= 0 ? index + 1 : null;
  const queueAhead = Math.max((position || 1) - 1, 0);
  const avgConsultationTime = await getAverageConsultationTime(queueEntry.department);
  const estimatedWaitMinutes = estimateWaitTime(queueAhead, avgConsultationTime);
  const currentInProgress = sortedQueue.find((item) => item.status === 'in-progress');

  return {
    position,
    queueAhead,
    avgConsultationTime,
    estimatedWaitMinutes,
    currentTokenNumber: currentInProgress?.tokenNumber || null,
    alert:
      position === 1
        ? 'You are next'
        : position && position <= 3
        ? 'Your turn is coming'
        : null,
  };
};

const formatQueuePayload = (queueEntry, metrics) => {
  if (!queueEntry || !metrics) return null;

  return {
    queueId: queueEntry._id,
    tokenNumber: queueEntry.tokenNumber,
    department: queueEntry.department,
    status: queueEntry.status,
    priority: queueEntry.priority,
    position: metrics.position,
    queueAhead: metrics.queueAhead,
    patientsAhead: metrics.queueAhead,
    currentTokenNumber: metrics.currentTokenNumber,
    averageConsultationTime: metrics.avgConsultationTime,
    estimatedWaitTime: metrics.estimatedWaitMinutes,
    estimatedWaitTimeLabel: `${metrics.estimatedWaitMinutes} minutes`,
    alert: metrics.alert,
  };
};

const createQueueEntry = async ({ patient, department, priority, notes }) => {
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
    priority,
    tokenNumber,
    estimatedWaitTime,
    notes: notes || 'Registered by patient',
  });

  return { queueEntry, avgConsultationTime, estimatedWaitTime };
};

const generatePatientToken = (id) => {
  return jwt.sign(
    { id, role: 'Patient', accountType: 'patient' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '1h' }
  );
};

const buildPatientDocument = (patient) => ({
  id: patient._id,
  patientId: patient.patientId,
  name: patient.name,
  email: patient.email,
  phoneNumber: patient.phoneNumber,
  dateOfBirth: patient.dateOfBirth,
  gender: patient.gender,
  address: patient.address,
  department: patient.department,
  priority: patient.priority,
  symptoms: patient.symptoms || [],
  allergies: patient.allergies || [],
  medicalHistory: patient.medicalHistory || [],
  vitals: patient.vitals || {},
});

const validatePatientRegistration = (payload, requirePassword) => {
  const name = String(payload.name || '').trim();
  const contact = resolveContact(payload);
  const password = payload.password;
  const gender = payload.gender;
  const department = payload.department;
  const dateOfBirth = resolveDateOfBirth(payload.dateOfBirth, payload.age);

  if (!name) {
    throw new ErrorHandler('Name is required', 400);
  }
  if (!contact) {
    throw new ErrorHandler('Contact number is required', 400);
  }
  if (requirePassword && (!password || String(password).length < 6)) {
    throw new ErrorHandler('Password must be at least 6 characters', 400);
  }
  if (!dateOfBirth) {
    throw new ErrorHandler('Valid dateOfBirth or age is required', 400);
  }
  if (!['Male', 'Female', 'Other'].includes(gender)) {
    throw new ErrorHandler('Gender must be Male, Female, or Other', 400);
  }
  if (!validateDepartment(department)) {
    throw new ErrorHandler('Invalid department', 400);
  }

  return { name, contact, password, gender, department, dateOfBirth };
};

const patientRegister = asyncHandler(async (req, res, next) => {
  const { name, contact, password, gender, department, dateOfBirth } =
    validatePatientRegistration(req.body, true);

  const existingPatient = await Patient.findOne({ phoneNumber: contact });
  if (existingPatient) {
    return next(new ErrorHandler('A patient with this contact already exists', 400));
  }

  const symptoms = normalizeSymptoms(req.body.symptoms);
  if (!symptoms.length) {
    return next(new ErrorHandler('At least one symptom is required', 400));
  }

  const requestedPriority = req.body.priority;
  const normalizedPriority = PRIORITIES.includes(requestedPriority)
    ? requestedPriority
    : assignPriority(symptoms, {});

  const patient = await Patient.create({
    name,
    email: req.body.email ? String(req.body.email).trim().toLowerCase() : undefined,
    phoneNumber: contact,
    password,
    dateOfBirth,
    gender,
    department,
    priority: normalizePriority(normalizedPriority, 'Normal'),
    address: req.body.address ? String(req.body.address).trim() : '',
    symptoms,
    allergies: resolveArray(req.body.allergies),
    medicalHistory: resolveArray(req.body.medicalHistory),
    registeredBy: null,
  });

  const { queueEntry } = await createQueueEntry({
    patient,
    department,
    priority: patient.priority,
    notes: req.body.notes || 'Registered by patient',
  });

  const metrics = await getQueueMetrics(queueEntry.toObject());
  const token = generatePatientToken(patient._id);

  emitQueueUpdateEvent(req, department, 'patient-register', {
    queueId: queueEntry._id,
    tokenNumber: queueEntry.tokenNumber,
  });

  res.status(201).json({
    success: true,
    message: 'Patient registered and added to queue successfully',
    token,
    user: {
      id: patient._id,
      name: patient.name,
      role: 'Patient',
    },
    patient: buildPatientDocument(patient),
    queue: formatQueuePayload(queueEntry.toObject(), metrics),
  });
});

const patientLogin = asyncHandler(async (req, res, next) => {
  const identifier = String(
    req.body.contact || req.body.phoneNumber || req.body.email || ''
  )
    .trim()
    .toLowerCase();
  const password = req.body.password;

  if (!identifier || !password) {
    return next(new ErrorHandler('Please provide contact/email and password', 400));
  }

  const patient = await Patient.findOne({
    $or: [{ phoneNumber: identifier }, { email: identifier }],
  }).select('+password');

  if (!patient) {
    return next(new ErrorHandler('Invalid contact/email or password', 401));
  }

  const isPasswordMatch = await patient.matchPassword(password);
  if (!isPasswordMatch) {
    return next(new ErrorHandler('Invalid contact/email or password', 401));
  }

  const token = generatePatientToken(patient._id);
  patient.password = undefined;

  res.status(200).json({
    success: true,
    message: 'Patient login successful',
    token,
    user: {
      id: patient._id,
      name: patient.name,
      role: 'Patient',
    },
  });
});

const getLoggedInPatientProfile = asyncHandler(async (req, res, next) => {
  if (req.user?.role !== 'Patient') {
    return next(new ErrorHandler('Only patients can access this endpoint', 403));
  }

  const patient = await Patient.findById(req.userId).lean();
  if (!patient) {
    return next(new ErrorHandler('Patient not found', 404));
  }

  const queueEntry = await Queue.findOne({
    patientId: patient._id,
    status: { $in: ['waiting', 'in-progress'] },
  }).lean();

  const metrics = await getQueueMetrics(queueEntry);

  res.status(200).json({
    success: true,
    patient: buildPatientDocument(patient),
    queue: formatQueuePayload(queueEntry, metrics),
  });
});

const registerPatient = asyncHandler(async (req, res, next) => {
  const { name, contact, gender, department, dateOfBirth } =
    validatePatientRegistration(req.body, false);

  const existingPatient = await Patient.findOne({ phoneNumber: contact });
  if (existingPatient) {
    return next(new ErrorHandler('A patient with this contact already exists', 400));
  }

  const symptoms = normalizeSymptoms(req.body.symptoms);
  const requestedPriority = req.body.priority;
  const priority = PRIORITIES.includes(requestedPriority)
    ? requestedPriority
    : assignPriority(symptoms, {});

  const patient = await Patient.create({
    name,
    email: req.body.email ? String(req.body.email).trim().toLowerCase() : undefined,
    phoneNumber: contact,
    dateOfBirth,
    gender,
    department,
    priority,
    address: req.body.address ? String(req.body.address).trim() : '',
    symptoms,
    allergies: resolveArray(req.body.allergies),
    medicalHistory: resolveArray(req.body.medicalHistory),
    registeredBy: req.userId || null,
  });

  res.status(201).json({
    success: true,
    message: 'Patient registered successfully',
    patient: buildPatientDocument(patient),
  });
});

const addPatientToQueue = asyncHandler(async (req, res, next) => {
  const { patientId, department } = req.body;
  if (!patientId || !department) {
    return next(new ErrorHandler('patientId and department are required', 400));
  }
  if (!validateDepartment(department)) {
    return next(new ErrorHandler('Invalid department', 400));
  }

  const patient = await Patient.findById(patientId);
  if (!patient) {
    return next(new ErrorHandler('Patient not found', 404));
  }

  if (req.body.symptoms) {
    patient.symptoms = normalizeSymptoms(req.body.symptoms);
  }

  if (req.body.vitals) {
    patient.vitals = {
      ...patient.vitals,
      ...req.body.vitals,
      recordedAt: new Date(),
    };
  }

  if (department !== patient.department) {
    patient.department = department;
  }

  await patient.save();

  const priority = normalizePriority(
    req.body.priority,
    assignPriority(patient.symptoms || [], patient.vitals || {})
  );

  const { queueEntry } = await createQueueEntry({
    patient,
    department,
    priority,
    notes: req.body.notes || 'Added to queue by staff',
  });

  const metrics = await getQueueMetrics(queueEntry.toObject());

  emitQueueUpdateEvent(req, department, 'patient-added-to-queue', {
    queueId: queueEntry._id,
    tokenNumber: queueEntry.tokenNumber,
  });

  res.status(201).json({
    success: true,
    message: 'Patient added to queue successfully',
    queue: formatQueuePayload(queueEntry.toObject(), metrics),
  });
});

const getPatientDetails = asyncHandler(async (req, res, next) => {
  const { patientId } = req.params;

  if (req.user?.role === 'Patient' && req.userId !== patientId) {
    return next(new ErrorHandler('You can only access your own profile', 403));
  }

  const patient = await Patient.findById(patientId)
    .populate('registeredBy', 'name email role')
    .lean();

  if (!patient) {
    return next(new ErrorHandler('Patient not found', 404));
  }

  res.status(200).json({
    success: true,
    patient: buildPatientDocument(patient),
  });
});

const getPatientProfile = asyncHandler(async (req, res, next) => {
  const { patientId } = req.params;
  const patient = await Patient.findById(patientId).lean();

  if (!patient) {
    return next(new ErrorHandler('Patient not found', 404));
  }

  const queueEntry = await Queue.findOne({
    patientId: patient._id,
    status: { $in: ['waiting', 'in-progress'] },
  }).lean();

  const metrics = await getQueueMetrics(queueEntry);

  res.status(200).json({
    success: true,
    patient: buildPatientDocument(patient),
    queue: formatQueuePayload(queueEntry, metrics),
  });
});

const updatePatientVitals = asyncHandler(async (req, res, next) => {
  const { patientId } = req.params;

  const heartRate = Number(req.body.heartRate ?? req.body.pulse);
  const respiratoryRate = Number(
    req.body.respiratoryRate ?? req.body.respiratory_rate
  );
  const temperature = Number(req.body.temperature);

  const bloodPressure =
    req.body.bloodPressure ||
    (req.body.bp_systolic && req.body.bp_diastolic
      ? `${req.body.bp_systolic}/${req.body.bp_diastolic}`
      : undefined);

  const vitalsPayload = {
    bloodPressure,
    temperature: Number.isFinite(temperature) ? temperature : undefined,
    heartRate: Number.isFinite(heartRate) ? heartRate : undefined,
    respiratoryRate: Number.isFinite(respiratoryRate) ? respiratoryRate : undefined,
    recordedAt: new Date(),
  };

  const cleanedVitals = Object.fromEntries(
    Object.entries(vitalsPayload).filter(([, value]) => value !== undefined && value !== null)
  );

  if (Object.keys(cleanedVitals).length === 0) {
    return next(new ErrorHandler('At least one vital field is required', 400));
  }

  const patient = await Patient.findByIdAndUpdate(
    patientId,
    { $set: Object.fromEntries(Object.entries(cleanedVitals).map(([k, v]) => [`vitals.${k}`, v])) },
    { new: true, runValidators: true }
  ).lean();

  if (!patient) {
    return next(new ErrorHandler('Patient not found', 404));
  }

  const queueEntry = await Queue.findOne({
    patientId,
    status: { $in: ['waiting', 'in-progress'] },
  });

  if (queueEntry) {
    queueEntry.priority = assignPriority(patient.symptoms || [], {
      ...(patient.vitals || {}),
      ...cleanedVitals,
    });
    await queueEntry.save();
  }

  res.status(200).json({
    success: true,
    message: 'Vitals updated successfully',
    patient: buildPatientDocument(patient),
  });
});

const selfRegisterPatient = asyncHandler(async (req, res, next) => {
  const { name, contact, gender, department, dateOfBirth } =
    validatePatientRegistration(req.body, false);

  const existingPatient = await Patient.findOne({ phoneNumber: contact });
  if (existingPatient) {
    return next(new ErrorHandler('A patient with this contact already exists', 400));
  }

  const symptoms = normalizeSymptoms(req.body.symptoms);
  if (!symptoms.length) {
    return next(new ErrorHandler('At least one symptom is required', 400));
  }

  const priority = normalizePriority(req.body.priority, assignPriority(symptoms, {}));

  const patient = await Patient.create({
    name,
    email: req.body.email ? String(req.body.email).trim().toLowerCase() : undefined,
    phoneNumber: contact,
    dateOfBirth,
    gender,
    department,
    priority,
    address: req.body.address ? String(req.body.address).trim() : '',
    symptoms,
    allergies: resolveArray(req.body.allergies),
    medicalHistory: resolveArray(req.body.medicalHistory),
    registeredBy: null,
  });

  const { queueEntry } = await createQueueEntry({
    patient,
    department,
    priority,
    notes: req.body.notes || 'Self-registered by patient',
  });

  const metrics = await getQueueMetrics(queueEntry.toObject());

  emitQueueUpdateEvent(req, department, 'patient-self-register', {
    queueId: queueEntry._id,
    tokenNumber: queueEntry.tokenNumber,
  });

  res.status(201).json({
    success: true,
    message: 'Patient self-registered and added to queue successfully',
    patient: buildPatientDocument(patient),
    queue: formatQueuePayload(queueEntry.toObject(), metrics),
  });
});

module.exports = {
  patientRegister,
  patientLogin,
  getLoggedInPatientProfile,
  registerPatient,
  addPatientToQueue,
  getPatientDetails,
  getPatientProfile,
  updatePatientVitals,
  selfRegisterPatient,
};
