import React, { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import SuccessAlert from '../components/SuccessAlert';
import QueueCard from '../components/QueueCard';
import VitalsForm from '../components/VitalsForm';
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
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container py-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-8">Doctor Dashboard</h1>

        {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}
        {success && <SuccessAlert message={success} onDismiss={() => setSuccess('')} />}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="card bg-blue-50 border-l-4 border-blue-500">
            <p className="text-gray-600 font-semibold">Department</p>
            <p className="text-2xl font-bold text-blue-700">{department || 'N/A'}</p>
          </div>
          <div className="card bg-indigo-50 border-l-4 border-indigo-500">
            <p className="text-gray-600 font-semibold">Total Patients In Queue</p>
            <p className="text-2xl font-bold text-indigo-700">{totalPatients}</p>
          </div>
          <div className="card bg-green-50 border-l-4 border-green-500">
            <p className="text-gray-600 font-semibold">Current Token Serving</p>
            <p className="text-2xl font-bold text-green-700">
              {currentTokenNumber ? `#${currentTokenNumber}` : 'None'}
            </p>
          </div>
        </div>

        <div className="card mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Queue Controls</h2>
              <p className="text-gray-600">
                Avg consultation time: {averageConsultationTime} minutes
              </p>
            </div>
            <button onClick={handleCallNext} disabled={actionLoading} className="btn-primary">
              {actionLoading ? 'Processing...' : 'Call Next Patient'}
            </button>
          </div>
        </div>

        {currentPatient ? (
          <div className="card mb-6 bg-emerald-50 border-l-4 border-emerald-500">
            <h3 className="text-xl font-bold text-emerald-800 mb-2">Current Patient</h3>
            <p className="text-gray-800 font-semibold">
              {currentPatient.patientId?.name || currentPatient.patientDetails?.name || 'Unknown'}
            </p>
            <p className="text-gray-700">Token #{currentPatient.tokenNumber}</p>
            <p className="text-gray-700">Priority: {currentPatient.priority}</p>
            <p className="text-gray-700">Status: {currentPatient.status}</p>
            <p className="text-gray-700 mt-2">
              Response Timer:{' '}
              <span className="font-bold">
                {countdownSeconds === null ? '00:00' : formatTimer(countdownSeconds)}
              </span>
            </p>
            {countdownSeconds === 0 ? (
              <p className="text-sm text-red-700 mt-1">
                No response window elapsed. System will auto mark no-show and move next.
              </p>
            ) : null}
          </div>
        ) : null}

        {showVitalsForm && selectedPatient && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
                <h3 className="font-bold text-lg">
                  Patient:{' '}
                  {selectedPatient.patientId?.name ||
                    selectedPatient.patientDetails?.name ||
                    selectedPatient.patientName}
                </h3>
                <button
                  onClick={() => setShowVitalsForm(false)}
                  className="text-gray-500 hover:text-gray-700 font-bold text-xl"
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
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Department Queue</h2>
          {!queues.length ? (
            <div className="text-center py-8">
              <p className="text-gray-600 text-lg">No active patients in queue.</p>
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
