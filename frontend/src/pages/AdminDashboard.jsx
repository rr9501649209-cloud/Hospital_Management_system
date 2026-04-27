import React, { useEffect, useMemo, useState } from 'react';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import SuccessAlert from '../components/SuccessAlert';
import { api } from '../services/api';

/**
 * Admin dashboard with live stats and management actions.
 */
const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState({ doctors: [], receptionists: [] });
  const [queueOverview, setQueueOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const statsResponse = await api.admin.getStats();
      if (statsResponse.success) {
        setStats(statsResponse.stats || statsResponse.data || statsResponse);
      } else {
        setError(statsResponse.message || 'Failed to load dashboard stats');
      }
    } catch (requestError) {
      setError(`Failed to load dashboard data: ${requestError.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const performAction = async (action, successMessage) => {
    try {
      setActionLoading(true);
      setError('');
      await action();
      setSuccess(successMessage);
    } catch (requestError) {
      setError(requestError.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLoadUsers = async () => {
    await performAction(async () => {
      const response = await api.admin.getUsers();
      if (!response.success) throw new Error(response.message || 'Failed to load users');
      setUsers({
        doctors: response.doctors || [],
        receptionists: response.receptionists || [],
      });
    }, 'User list loaded successfully');
  };

  const handleLoadQueueOverview = async () => {
    await performAction(async () => {
      const response = await api.admin.getQueueOverview();
      if (!response.success) throw new Error(response.message || 'Failed to load queue overview');
      setQueueOverview(response.stats || null);
    }, 'Queue overview loaded successfully');
  };

  const handleExportSnapshot = async () => {
    await performAction(async () => {
      const payload = {
        generatedAt: new Date().toISOString(),
        stats,
        users,
        queueOverview,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `admin-dashboard-snapshot-${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    }, 'Dashboard snapshot exported');
  };

  const doctorCount = useMemo(() => users.doctors?.length || 0, [users.doctors]);
  const receptionistCount = useMemo(
    () => users.receptionists?.length || 0,
    [users.receptionists]
  );

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container py-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-8">Admin Dashboard</h1>

        {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}
        {success && <SuccessAlert message={success} onDismiss={() => setSuccess('')} />}

        {stats ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="card bg-blue-50 border-l-4 border-blue-500">
                <p className="text-gray-600 font-semibold">Total Doctors</p>
                <p className="text-3xl font-bold text-blue-600">{stats.totalDoctors || 0}</p>
              </div>

              <div className="card bg-blue-50 border-l-4 border-blue-500">
                <p className="text-gray-600 font-semibold">Total Patients</p>
                <p className="text-3xl font-bold text-blue-600">{stats.totalPatients || 0}</p>
              </div>

              <div className="card bg-yellow-50 border-l-4 border-yellow-500">
                <p className="text-gray-600 font-semibold">Waiting</p>
                <p className="text-3xl font-bold text-yellow-600">{stats.waiting || 0}</p>
              </div>

              <div className="card bg-green-50 border-l-4 border-green-500">
                <p className="text-gray-600 font-semibold">In Progress</p>
                <p className="text-3xl font-bold text-green-600">{stats.inProgress || 0}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              <div className="card bg-indigo-50 border-l-4 border-indigo-500">
                <p className="text-gray-600 font-semibold">Completed</p>
                <p className="text-3xl font-bold text-indigo-600">{stats.completed || 0}</p>
              </div>
              <div className="card bg-red-50 border-l-4 border-red-500">
                <p className="text-gray-600 font-semibold">No Show</p>
                <p className="text-3xl font-bold text-red-600">
                  {stats.noShow || stats.noShowPatients || 0}
                </p>
              </div>
              <div className="card bg-slate-50 border-l-4 border-slate-500">
                <p className="text-gray-600 font-semibold">Avg Consultation</p>
                <p className="text-3xl font-bold text-slate-700">
                  {stats.averageConsultationTime || 0} min
                </p>
              </div>
            </div>
          </>
        ) : null}

        {stats && Array.isArray(stats.departmentStats) ? (
          <div className="card mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Queue by Department</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stats.departmentStats.map((dept) => (
                <div
                  key={dept._id || 'unknown'}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                >
                  <span className="font-semibold text-gray-700">{dept._id || 'Unknown'}</span>
                  <span className="bg-blue-600 text-white px-3 py-1 rounded-full font-bold">
                    {dept.total || 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="card mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={fetchDashboardData}
              disabled={actionLoading}
              className="btn-primary p-4 text-lg"
            >
              Refresh Stats
            </button>
            <button
              onClick={handleLoadUsers}
              disabled={actionLoading}
              className="btn-primary p-4 text-lg"
            >
              Load Users
            </button>
            <button
              onClick={handleLoadQueueOverview}
              disabled={actionLoading}
              className="btn-primary p-4 text-lg"
            >
              Load Queue Overview
            </button>
            <button
              onClick={handleExportSnapshot}
              disabled={actionLoading}
              className="btn-primary p-4 text-lg"
            >
              Export Snapshot
            </button>
          </div>
        </div>

        {users.doctors.length || users.receptionists.length ? (
          <div className="card mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Staff Overview</h2>
            <p className="text-gray-700 mb-2">Doctors: {doctorCount}</p>
            <p className="text-gray-700 mb-4">Receptionists: {receptionistCount}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Doctors</h3>
                <div className="space-y-2">
                  {users.doctors.map((doctor) => (
                    <div key={doctor._id} className="p-2 bg-gray-50 rounded">
                      <p className="font-semibold">{doctor.name}</p>
                      <p className="text-sm text-gray-600">{doctor.email}</p>
                      <p className="text-sm text-gray-600">
                        Department: {doctor.department || 'N/A'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Receptionists</h3>
                <div className="space-y-2">
                  {users.receptionists.map((staff) => (
                    <div key={staff._id} className="p-2 bg-gray-50 rounded">
                      <p className="font-semibold">{staff.name}</p>
                      <p className="text-sm text-gray-600">{staff.email}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {queueOverview ? (
          <div className="card">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Queue Overview</h2>
            <p className="text-gray-700">Total Patients: {queueOverview.totalPatients || 0}</p>
            <p className="text-gray-700">Waiting: {queueOverview.waitingPatients || 0}</p>
            <p className="text-gray-700">In Progress: {queueOverview.inProgressPatients || 0}</p>
            <p className="text-gray-700">Completed: {queueOverview.completedPatients || 0}</p>
            <p className="text-gray-700">No Show: {queueOverview.noShowPatients || 0}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AdminDashboard;
