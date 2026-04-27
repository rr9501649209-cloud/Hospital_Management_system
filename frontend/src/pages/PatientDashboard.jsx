import React, { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import Navbar from '../components/Navbar';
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
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Patient Dashboard</h1>
              <p className="text-gray-600 mt-2">
                Live queue status, token updates, and turn alerts.
              </p>
            </div>
            <button onClick={fetchPatientProfile} className="btn-primary">
              Refresh
            </button>
          </div>

          {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}

          {alertMessage ? (
            <div className="mt-6 p-4 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 font-semibold">
              {alertMessage}
            </div>
          ) : null}

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border rounded-lg p-6 bg-gray-50">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Profile Details</h2>
              {!patient ? (
                <p className="text-gray-600">No profile information available.</p>
              ) : (
                <div className="space-y-3 text-gray-700">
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

            <div className="border rounded-lg p-6 bg-gray-50">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Queue Information</h2>
              {!queueInfo ? (
                <p className="text-gray-600">No active queue entry found.</p>
              ) : (
                <div className="space-y-3 text-gray-700">
                  <p>
                    <strong>Current token serving:</strong>{' '}
                    {currentTokenNumber ? `#${currentTokenNumber}` : 'N/A'}
                  </p>
                  <p>
                    <strong>Your token:</strong> #{queueInfo.tokenNumber}
                  </p>
                  <p>
                    <strong>Department:</strong> {queueInfo.department}
                  </p>
                  <p>
                    <strong>Status:</strong> {queueInfo.status}
                  </p>
                  <p>
                    <strong>Priority:</strong> {queueInfo.priority}
                  </p>
                  <p>
                    <strong>Queue position:</strong>{' '}
                    {waitTimeInfo?.position || queueInfo.position || 'N/A'}
                  </p>
                  <p>
                    <strong>Patients ahead:</strong> {patientsAhead}
                  </p>
                  <p>
                    <strong>Average consultation time:</strong>{' '}
                    {waitTimeInfo?.averageConsultationTime ||
                      queueInfo.averageConsultationTime ||
                      'N/A'}{' '}
                    minutes
                  </p>
                  <p>
                    <strong>Estimated wait time:</strong> {displayedWaitTime}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
