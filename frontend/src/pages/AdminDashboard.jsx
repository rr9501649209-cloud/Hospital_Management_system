import React, { useEffect, useMemo, useState } from 'react';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import SuccessAlert from '../components/SuccessAlert';
import InsightShowcase from '../components/InsightShowcase';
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
    <div className="premium-shell">
      <Navbar />

      <div className="container py-8">
        <div className="page-hero flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">Executive overview</p>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">
              Monitor staffing, patient movement, queue load, and operational snapshots.
            </p>
          </div>
          <button onClick={fetchDashboardData} disabled={actionLoading} className="btn-secondary">
            Refresh Stats
          </button>
        </div>

        {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}
        {success && <SuccessAlert message={success} onDismiss={() => setSuccess('')} />}

        <InsightShowcase />

        {stats ? (
          <>
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="metric-card stagger-1">
                <p className="metric-label">Total Doctors</p>
                <p className="metric-value text-blue-600">{stats.totalDoctors || 0}</p>
              </div>

              <div className="metric-card stagger-2">
                <p className="metric-label">Total Patients</p>
                <p className="metric-value text-blue-700">{stats.totalPatients || 0}</p>
              </div>

              <div className="metric-card stagger-3">
                <p className="metric-label">Waiting</p>
                <p className="metric-value text-amber-600">{stats.waiting || 0}</p>
              </div>

              <div className="metric-card stagger-4">
                <p className="metric-label">In Progress</p>
                <p className="metric-value text-sky-600">{stats.inProgress || 0}</p>
              </div>
            </div>

            <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="metric-card">
                <p className="metric-label">Completed</p>
                <p className="metric-value text-indigo-700">{stats.completed || 0}</p>
              </div>
              <div className="metric-card">
                <p className="metric-label">No Show</p>
                <p className="metric-value text-rose-700">
                  {stats.noShow || stats.noShowPatients || 0}
                </p>
              </div>
              <div className="metric-card">
                <p className="metric-label">Avg Consultation</p>
                <p className="metric-value text-slate-800">
                  {stats.averageConsultationTime || 0} min
                </p>
              </div>
            </div>
          </>
        ) : null}

        {stats && Array.isArray(stats.departmentStats) ? (
          <div className="card mb-8">
            <h2 className="section-title mb-4">Queue by Department</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {stats.departmentStats.map((dept) => (
                <div
                  key={dept._id || 'unknown'}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4"
                >
                  <span className="font-semibold text-slate-700">{dept._id || 'Unknown'}</span>
                  <span className="pill bg-blue-600 text-white">
                    {dept.total || 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="card mb-8">
          <h2 className="section-title mb-4">Actions</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <button
              onClick={handleLoadUsers}
              disabled={actionLoading}
              className="btn-primary py-4 text-base"
            >
              Load Users
            </button>
            <button
              onClick={handleLoadQueueOverview}
              disabled={actionLoading}
              className="btn-primary py-4 text-base"
            >
              Load Queue Overview
            </button>
            <button
              onClick={handleExportSnapshot}
              disabled={actionLoading}
              className="btn-secondary py-4 text-base"
            >
              Export Snapshot
            </button>
          </div>
        </div>

        {users.doctors.length || users.receptionists.length ? (
          <div className="card mb-8">
            <h2 className="section-title mb-2">Staff Overview</h2>
            <p className="mb-4 text-slate-600">
              Doctors: {doctorCount} | Receptionists: {receptionistCount}
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <h3 className="mb-3 font-semibold text-slate-800">Doctors</h3>
                <div className="space-y-2">
                  {users.doctors.map((doctor) => (
                    <div key={doctor._id} className="premium-table-row">
                      <p className="font-semibold">{doctor.name}</p>
                      <p className="text-sm text-slate-600">{doctor.email}</p>
                      <p className="text-sm text-slate-600">
                        Department: {doctor.department || 'N/A'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="mb-3 font-semibold text-slate-800">Receptionists</h3>
                <div className="space-y-2">
                  {users.receptionists.map((staff) => (
                    <div key={staff._id} className="premium-table-row">
                      <p className="font-semibold">{staff.name}</p>
                      <p className="text-sm text-slate-600">{staff.email}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {queueOverview ? (
          <div className="card">
            <h2 className="section-title mb-4">Queue Overview</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <p className="premium-table-row">Total: {queueOverview.totalPatients || 0}</p>
              <p className="premium-table-row">Waiting: {queueOverview.waitingPatients || 0}</p>
              <p className="premium-table-row">In Progress: {queueOverview.inProgressPatients || 0}</p>
              <p className="premium-table-row">Completed: {queueOverview.completedPatients || 0}</p>
              <p className="premium-table-row">No Show: {queueOverview.noShowPatients || 0}</p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AdminDashboard;
