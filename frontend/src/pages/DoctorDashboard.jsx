import React, { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import SuccessAlert from '../components/SuccessAlert';
import QueueCard from '../components/QueueCard';
import VitalsForm from '../components/VitalsForm';
import InsightShowcase from '../components/InsightShowcase';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const initialVitals = {
  bp_systolic: '',
  bp_diastolic: '',
  temperature: '',
  heartRate: '',
  respiratoryRate: '',
  notes: '',
};

const API_URL =
  import.meta.env.VITE_API_URL || `${window.location.origin}/api`;
const SOCKET_URL = API_URL.replace('/api', '');

const formatTimer = (secondsRemaining) => {
  if (!Number.isFinite(secondsRemaining) || secondsRemaining < 0) return '00:00';
  const minutes = Math.floor(secondsRemaining / 60)
    .toString()
    .padStart(2, '0');
  const seconds = Math.floor(secondsRemaining % 60)
    .toString()
    .padStart(2, '0');
  return `${minutes}:${seconds}`;
};

/**
 * Doctor dashboard with queue operations + 2-minute response timer.
 */
const DoctorDashboard = () => {
  const { user } = useAuth();
  const [department, setDepartment] = useState('');
  const [queues, setQueues] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [totalPatients, setTotalPatients] = useState(0);
  const [currentTokenNumber, setCurrentTokenNumber] = useState(null);
  const [averageConsultationTime, setAverageConsultationTime] = useState(15);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showVitalsForm, setShowVitalsForm] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [vitals, setVitals] = useState(initialVitals);
  const [countdownSeconds, setCountdownSeconds] = useState(null);

  const currentPatientId = useMemo(() => currentPatient?._id || null, [currentPatient]);

  const applyQueuePayload = (payload) => {
    setDepartment(payload.department || payload.doctor?.department || user?.department || '');
    setQueues(payload.queue || []);
    setCurrentPatient(payload.currentPatient || null);
    setTotalPatients(payload.totalPatients ?? payload.queue?.length ?? 0);
    setCurrentTokenNumber(payload.currentTokenNumber || null);
    if (payload.averageConsultationTime) {
      setAverageConsultationTime(payload.averageConsultationTime);
    }
  };

  const fetchQueue = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.doctor.getQueue(department || undefined);

      if (!response.success) {
        setError(response.message || 'Failed to load doctor queue');
        return;
      }

      applyQueuePayload(response);
    } catch (requestError) {
      setError(requestError.message || 'Failed to load doctor queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  useEffect(() => {
    const roomDepartment = department || user?.department;
    if (!roomDepartment) return undefined;

    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      socket.emit('joinDepartment', roomDepartment);
    });

    socket.on('queue:update', (payload) => {
      if (!payload?.department || payload.department !== roomDepartment) return;
      if (Array.isArray(payload.queue)) {
        applyQueuePayload(payload);
      } else {
        fetchQueue();
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [department, user?.department]);

  useEffect(() => {
    if (!currentPatient?.responseDeadlineAt) {
      setCountdownSeconds(null);
      return undefined;
    }

    const deadline = new Date(currentPatient.responseDeadlineAt).getTime();
    const tick = () => {
      const remaining = Math.ceil((deadline - Date.now()) / 1000);
      setCountdownSeconds(Math.max(remaining, 0));
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [currentPatient?.responseDeadlineAt, currentPatientId]);

  const performAction = async (callback, successMessage) => {
    try {
      setActionLoading(true);
      setError('');
      const response = await callback();
      if (!response.success) {
        throw new Error(response.message || 'Operation failed');
      }
      applyQueuePayload(response);
      setSuccess(response.message || successMessage);
    } catch (requestError) {
      setError(requestError.message || 'Operation failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCallNext = async () => {
    await performAction(
      () => api.doctor.callNext(department || undefined),
      'Patient called successfully'
    );
  };

  const handleComplete = async (queueItem) => {
    await performAction(
      () => api.doctor.completeConsultation(queueItem._id),
      `Completed token #${queueItem.tokenNumber}`
    );
  };

  const handleRemove = async (queueItem) => {
    await performAction(
      () => api.doctor.removePatient(queueItem._id, 'Removed by doctor'),
      `Removed token #${queueItem.tokenNumber} from queue`
    );
  };

  const handleVitalsInputChange = (event) => {
    const { name, value } = event.target;
    setVitals((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleVitalsSubmit = async (event) => {
    event.preventDefault();
    if (!selectedPatient) return;

    const patientId =
      selectedPatient.patientId?._id ||
      selectedPatient.patientId ||
      selectedPatient.patient?._id;

    if (!patientId) {
      setError('Unable to determine patient ID for vitals update');
      return;
    }

    try {
      setActionLoading(true);
      setError('');
      const response = await api.patient.updateVitals(patientId, vitals);
      if (!response.success) {
        throw new Error(response.message || 'Failed to update vitals');
      }
      setShowVitalsForm(false);
      setSelectedPatient(null);
      setVitals(initialVitals);
      setSuccess('Vitals updated successfully');
      await fetchQueue();
    } catch (requestError) {
      setError(requestError.message || 'Failed to update vitals');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading doctor queue..." />;

  return (
    <div className="premium-shell">
      <Navbar />

      <div className="container py-8">
        <div className="page-hero flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">Clinical queue</p>
            <h1 className="page-title">Doctor Dashboard</h1>
            <p className="page-subtitle">
              Call patients, track live queue movement, record vitals, and close consultations.
            </p>
          </div>
          <button onClick={handleCallNext} disabled={actionLoading} className="btn-primary">
            {actionLoading ? 'Processing...' : 'Call Next Patient'}
          </button>
        </div>

        {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}
        {success && <SuccessAlert message={success} onDismiss={() => setSuccess('')} />}

        <InsightShowcase
          eyebrow="Clinical stories"
          title="Every token moves with context"
          subtitle="Visual snapshots help clinical teams read flow, urgency, and readiness at a glance."
        />

        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="metric-card stagger-1">
            <p className="metric-label">Department</p>
            <p className="metric-value text-blue-600">{department || 'N/A'}</p>
          </div>
          <div className="metric-card stagger-2">
            <p className="metric-label">Total Patients In Queue</p>
            <p className="metric-value text-indigo-700">{totalPatients}</p>
          </div>
          <div className="metric-card stagger-3">
            <p className="metric-label">Current Token Serving</p>
            <p className="metric-value text-sky-600">
              {currentTokenNumber ? `#${currentTokenNumber}` : 'None'}
            </p>
          </div>
        </div>

        <div className="card mb-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="section-title">Queue Controls</h2>
              <p className="text-slate-600">
                Avg consultation time: {averageConsultationTime} minutes
              </p>
            </div>
            <button onClick={fetchQueue} disabled={actionLoading} className="btn-secondary">
              Refresh Queue
            </button>
          </div>
        </div>

        {currentPatient ? (
          <div className="dynamic-strip mb-6 rounded-lg border border-sky-200 bg-sky-50 p-6 shadow-sm">
            <h3 className="mb-2 flex items-center gap-2 text-xl font-bold text-blue-950">
              <span className="live-dot" />
              Current Patient
            </h3>
            <p className="text-lg font-semibold text-slate-950">
              {currentPatient.patientId?.name || currentPatient.patientDetails?.name || 'Unknown'}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 text-slate-700 sm:grid-cols-4">
              <p className="rounded-lg bg-white/80 p-3">Token #{currentPatient.tokenNumber}</p>
              <p className="rounded-lg bg-white/80 p-3">Priority: {currentPatient.priority}</p>
              <p className="rounded-lg bg-white/80 p-3">Status: {currentPatient.status}</p>
              <p className="rounded-lg bg-white/80 p-3">
              Response Timer:{' '}
              <span className="font-bold">
                {countdownSeconds === null ? '00:00' : formatTimer(countdownSeconds)}
              </span>
            </p>
            </div>
            {countdownSeconds === 0 ? (
              <p className="mt-3 text-sm font-semibold text-rose-700">
                No response window elapsed. System will auto mark no-show and move next.
              </p>
            ) : null}
          </div>
        ) : null}

        {showVitalsForm && selectedPatient && (
          <div className="modal-backdrop">
            <div className="modal-panel max-h-[85vh] max-w-md overflow-y-auto">
              <div className="sticky top-0 flex items-center justify-between border-b bg-white p-4">
                <h3 className="font-bold text-lg">
                  Patient:{' '}
                  {selectedPatient.patientId?.name ||
                    selectedPatient.patientDetails?.name ||
                    selectedPatient.patientName}
                </h3>
                <button
                  onClick={() => setShowVitalsForm(false)}
                  className="text-xl font-bold text-slate-500 hover:text-slate-900"
                >
                  x
                </button>
              </div>
              <div className="p-4">
                <VitalsForm
                  vitals={vitals}
                  onInputChange={handleVitalsInputChange}
                  onSubmit={handleVitalsSubmit}
                  loading={actionLoading}
                />
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <h2 className="section-title mb-6">Department Queue</h2>
          {!queues.length ? (
            <div className="text-center py-8">
              <p className="text-lg text-slate-600">No active patients in queue.</p>
            </div>
          ) : (
            queues.map((queueItem) => (
              <QueueCard
                key={queueItem._id}
                patient={queueItem}
                isCurrent={queueItem._id === currentPatientId}
                onComplete={queueItem.status === 'in-progress' ? handleComplete : undefined}
                onRemove={handleRemove}
                onEnterVitals={(patient) => {
                  setSelectedPatient(patient);
                  setShowVitalsForm(true);
                }}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;
