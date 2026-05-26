import React, { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import Navbar from '../components/Navbar';
import InsightShowcase from '../components/InsightShowcase';
import { useAuth } from '../context/AuthContext';

const API_URL =
  import.meta.env.VITE_API_URL || `${window.location.origin}/api`;
const SOCKET_URL = API_URL.replace('/api', '');

/**
 * Patient dashboard with queue alerts and token visibility.
 */
export default function PatientDashboard() {
  const { user } = useAuth();
  const [patient, setPatient] = useState(null);
  const [queueInfo, setQueueInfo] = useState(null);
  const [waitTimeInfo, setWaitTimeInfo] = useState(null);
  const [liveAlert, setLiveAlert] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPatientProfile = async () => {
    try {
      setLoading(true);
      setError('');

      const profileResponse = await api.patient.getProfile();
      if (!profileResponse.success) {
        setError(profileResponse.message || 'Failed to load patient profile');
        return;
      }

      const patientData = profileResponse.patient || null;
      const queueData = profileResponse.queue || null;
      setPatient(patientData);
      setQueueInfo(queueData);

      if (patientData?.id) {
        try {
          const waitResponse = await api.queue.getWaitTime(patientData.id);
          if (waitResponse.success) {
            setWaitTimeInfo(waitResponse.data || null);
          } else {
            setWaitTimeInfo(null);
          }
        } catch {
          setWaitTimeInfo(null);
        }
      }
    } catch (requestError) {
      setError(requestError.message || 'Failed to load patient profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientProfile();
  }, []);

  useEffect(() => {
    if (!patient?.id) return undefined;

    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      socket.emit('joinPatient', patient.id);
      if (queueInfo?.department) {
        socket.emit('joinDepartment', queueInfo.department);
      }
    });

    socket.on('patient:alert', (payload) => {
      if (!payload?.message) return;
      setLiveAlert(payload.message);
      fetchPatientProfile();
    });

    socket.on('queue:update', (payload) => {
      if (!queueInfo?.department || payload?.department !== queueInfo.department) return;
      fetchPatientProfile();
    });

    return () => {
      socket.disconnect();
    };
  }, [patient?.id, queueInfo?.department]);

  const displayedWaitTime =
    waitTimeInfo?.waitTimeLabel ||
    queueInfo?.estimatedWaitTimeLabel ||
    (Number.isFinite(queueInfo?.estimatedWaitTime)
      ? `${queueInfo.estimatedWaitTime} minutes`
      : 'N/A');

  const patientsAhead = useMemo(
    () => waitTimeInfo?.queueLength ?? queueInfo?.patientsAhead ?? queueInfo?.queueAhead ?? 'N/A',
    [waitTimeInfo, queueInfo]
  );

  const currentTokenNumber = waitTimeInfo?.currentTokenNumber || queueInfo?.currentTokenNumber;
  const alertMessage =
    liveAlert || waitTimeInfo?.alert || queueInfo?.alert || (patientsAhead === 0 ? 'You are next' : '');

  if (loading) {
    return <LoadingSpinner message="Loading patient dashboard..." />;
  }

  return (
    <div className="premium-shell">
      <Navbar />
      <div className="container py-8">
        <div className="page-hero">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Patient portal</p>
              <h1 className="page-title">Patient Dashboard</h1>
              <p className="page-subtitle">
                Live queue status, token updates, and turn alerts.
              </p>
            </div>
            <button onClick={fetchPatientProfile} className="btn-primary">
              Refresh
            </button>
          </div>

          {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}

          {alertMessage ? (
            <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 font-semibold text-amber-900">
              {alertMessage}
            </div>
          ) : null}
        </div>

          <InsightShowcase
            eyebrow="Care journey"
            title="A calmer way to follow your hospital visit"
            subtitle="Patients can see status, estimated wait, and queue movement in a more visual experience."
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card">
              <h2 className="section-title mb-4">Profile Details</h2>
              {!patient ? (
                <p className="text-slate-600">No profile information available.</p>
              ) : (
                <div className="space-y-3 text-slate-700">
                  <p>
                    <strong>Name:</strong> {patient.name}
                  </p>
                  <p>
                    <strong>Email:</strong> {patient.email || 'N/A'}
                  </p>
                  <p>
                    <strong>Contact:</strong> {patient.phoneNumber || 'N/A'}
                  </p>
                  <p>
                    <strong>Gender:</strong> {patient.gender || 'N/A'}
                  </p>
                  <p>
                    <strong>Date of Birth:</strong>{' '}
                    {patient.dateOfBirth
                      ? new Date(patient.dateOfBirth).toLocaleDateString()
                      : 'N/A'}
                  </p>
                  <p>
                    <strong>Address:</strong> {patient.address || 'N/A'}
                  </p>
                </div>
              )}
            </div>

            <div className="card">
              <h2 className="section-title mb-4">Queue Information</h2>
              {!queueInfo ? (
                <p className="text-slate-600">No active queue entry found.</p>
              ) : (
                <div>
                  <div className="dynamic-strip mb-5 rounded-lg bg-sky-50 p-5 text-center">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
                      Your token
                    </p>
                    <p className="mt-1 text-5xl font-bold text-blue-950">
                      #{queueInfo.tokenNumber}
                    </p>
                    <p className="mt-2 text-slate-600">Estimated wait: {displayedWaitTime}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <p className="premium-table-row">
                      <strong>Serving:</strong> {currentTokenNumber ? `#${currentTokenNumber}` : 'N/A'}
                    </p>
                    <p className="premium-table-row">
                      <strong>Department:</strong> {queueInfo.department}
                    </p>
                    <p className="premium-table-row">
                      <strong>Status:</strong> {queueInfo.status}
                    </p>
                    <p className="premium-table-row">
                      <strong>Priority:</strong> {queueInfo.priority}
                    </p>
                    <p className="premium-table-row">
                      <strong>Position:</strong> {waitTimeInfo?.position || queueInfo.position || 'N/A'}
                    </p>
                    <p className="premium-table-row">
                      <strong>Ahead:</strong> {patientsAhead}
                    </p>
                    <p className="premium-table-row sm:col-span-2">
                      <strong>Average consultation:</strong>{' '}
                      {waitTimeInfo?.averageConsultationTime ||
                        queueInfo.averageConsultationTime ||
                        'N/A'}{' '}
                      minutes
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
      </div>
    </div>
  );
}
