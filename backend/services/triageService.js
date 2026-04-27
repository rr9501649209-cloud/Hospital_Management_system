/**
 * Triage Service for assigning patient priority and queue utilities.
 * Priority levels: Emergency > Urgent > Normal > Low
 */

const PRIORITIES = ['Emergency', 'Urgent', 'Normal', 'Low'];

const normalizeSymptoms = (symptoms) => {
  if (!symptoms) return [];

  const symptomList = Array.isArray(symptoms) ? symptoms : [symptoms];

  return symptomList
    .map((entry) => {
      if (typeof entry === 'string') {
        const text = entry.trim();
        return text ? { text } : null;
      }

      if (entry && typeof entry === 'object') {
        const text = String(entry.text || entry.label || '').trim();
        return text ? { ...entry, text } : null;
      }

      return null;
    })
    .filter(Boolean);
};

/**
 * Assign priority based on symptoms and vitals.
 */
const assignPriority = (symptoms, vitals = {}) => {
  const emergencySymptoms = [
    'chest pain',
    'difficulty breathing',
    'shortness of breath',
    'unconscious',
    'severe bleeding',
    'seizure',
    'severe head injury',
  ];

  const urgentSymptoms = [
    'abdominal pain',
    'severe headache',
    'high fever',
    'fainting',
    'severe dizziness',
    'confusion',
  ];

  const symptomTexts = normalizeSymptoms(symptoms)
    .map((item) => item.text.toLowerCase())
    .join(' ');

  for (const symptom of emergencySymptoms) {
    if (symptomTexts.includes(symptom)) {
      return 'Emergency';
    }
  }

  for (const symptom of urgentSymptoms) {
    if (symptomTexts.includes(symptom)) {
      return 'Urgent';
    }
  }

  if (
    (vitals.heartRate && (vitals.heartRate > 120 || vitals.heartRate < 40)) ||
    (vitals.temperature && (vitals.temperature > 40 || vitals.temperature < 35)) ||
    (vitals.respiratoryRate &&
      (vitals.respiratoryRate > 30 || vitals.respiratoryRate < 10))
  ) {
    return 'Urgent';
  }

  if (
    (vitals.temperature && vitals.temperature > 38.5) ||
    (vitals.heartRate && vitals.heartRate > 100)
  ) {
    return 'Normal';
  }

  return 'Low';
};

/**
 * queueLength x averageConsultationTime (minutes).
 */
const estimateWaitTime = (queueLength, avgConsultationTime = 15) => {
  const safeQueueLength = Number.isFinite(Number(queueLength))
    ? Math.max(Number(queueLength), 0)
    : 0;
  const safeAvgTime = Number.isFinite(Number(avgConsultationTime))
    ? Math.max(Number(avgConsultationTime), 0)
    : 15;

  return Math.round(safeQueueLength * safeAvgTime);
};

const getPriorityValue = (priority) => {
  const priorityMap = {
    Emergency: 4,
    Urgent: 3,
    Normal: 2,
    Low: 1,
  };
  return priorityMap[priority] || 0;
};

const normalizePriority = (priority, fallback = 'Normal') => {
  if (PRIORITIES.includes(priority)) return priority;
  return fallback;
};

const sortQueueByPriority = (queueItems = []) => {
  return [...queueItems].sort((a, b) => {
    const priorityDiff = getPriorityValue(b.priority) - getPriorityValue(a.priority);
    if (priorityDiff !== 0) return priorityDiff;

    const arrivalA = new Date(a.arrivedAt || a.createdAt || Date.now());
    const arrivalB = new Date(b.arrivedAt || b.createdAt || Date.now());
    return arrivalA - arrivalB;
  });
};

module.exports = {
  PRIORITIES,
  assignPriority,
  normalizePriority,
  normalizeSymptoms,
  estimateWaitTime,
  getPriorityValue,
  sortQueueByPriority,
};
