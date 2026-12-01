import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { formatCurrency, formatMonthYear } from '../components/PayslipModal';

function formatTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

function formatStatusLabel(status) {
  if (!status) return '';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function EmployeeDashboard({ user }) {
  const [todayRecord, setTodayRecord] = useState(null);
  const [pendingLeavesCount, setPendingLeavesCount] = useState(0);
  const [latestLeave, setLatestLeave] = useState(null);
  const [leaveBalances, setLeaveBalances] = useState(null);
  const [latestPayslip, setLatestPayslip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadDashboard() {
    try {
      const [todayRes, leaveRes, balanceRes, payRes] = await Promise.all([
        api.get('/attendance/my/today'),
        api.get('/leaves/my'),
        api.get('/leaves/my/balance'),
        api.get('/payroll/my'),
      ]);

      const leavesList = leaveRes.data || [];
      const pending = leavesList.filter((item) => item.status === 'pending').length;
      const latest = payRes.data.length > 0 ? payRes.data[0] : null;

      setTodayRecord(todayRes.data.record || null);
      setPendingLeavesCount(pending);
      setLatestLeave(leavesList.length > 0 ? leavesList[0] : null);
      setLeaveBalances(balanceRes.data.balances || null);
      setLatestPayslip(latest);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleCheckIn() {
    setError('');
    setSuccess('');
    setActionLoading(true);
    try {
      const response = await api.post('/attendance/check-in');
      setTodayRecord(response.data);
      setSuccess('Checked in successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to check in.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCheckOut() {
    setError('');
    setSuccess('');
    setActionLoading(true);
    try {
      const response = await api.post('/attendance/check-out');
      setTodayRecord(response.data);
      setSuccess('Checked out successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to check out.');
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return <div className="loading-state">Loading your dashboard...</div>;
  }

  const attendanceStatusText = !todayRecord
    ? 'Not Checked In'
    : todayRecord.checkOut
    ? 'Completed'
    : 'Checked In';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user.name}</h1>
          <p className="page-subtitle">
            {user.designation} · {user.department} · ID: {user.employeeId}
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Today&apos;s Attendance</div>
          <div className="stat-value" style={{ fontSize: '20px' }}>
            {attendanceStatusText}
          </div>
          <div className="stat-note">
            In: {formatTime(todayRecord?.checkIn)} · Out: {formatTime(todayRecord?.checkOut)}
            {todayRecord ? ` · ${todayRecord.workingHours}` : ''}
          </div>
          <div style={{ marginTop: '14px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {!todayRecord && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleCheckIn}
                disabled={actionLoading}
              >
                {actionLoading ? 'Please wait...' : 'Check In'}
              </button>
            )}
            {todayRecord && !todayRecord.checkOut && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleCheckOut}
                disabled={actionLoading}
              >
                {actionLoading ? 'Please wait...' : 'Check Out'}
              </button>
            )}
            <Link to="/employee/attendance" className="btn btn-secondary btn-sm">
              History
            </Link>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Leave Requests</div>
          <div className="stat-value">{pendingLeavesCount}</div>
          <div className="stat-note">
            {latestLeave
              ? `Latest: ${latestLeave.leaveType} (${formatStatusLabel(latestLeave.status)})`
              : 'No leave requests yet'}
          </div>
          <div style={{ marginTop: '14px' }}>
            <Link to="/employee/leaves" className="btn btn-secondary btn-sm">
              Manage Leaves
            </Link>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Remaining Leave Balance</div>
          <div className="stat-value" style={{ fontSize: '20px' }}>
            {leaveBalances
              ? `${leaveBalances['Casual Leave']?.remaining ?? 0}C · ${
                  leaveBalances['Sick Leave']?.remaining ?? 0
                }S · ${leaveBalances['Paid Leave']?.remaining ?? 0}P`
              : '—'}
          </div>
          <div className="stat-note">Casual · Sick · Paid days remaining</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Latest Payslip</div>
          <div className="stat-value" style={{ fontSize: '20px' }}>
            {latestPayslip ? formatCurrency(latestPayslip.netSalary) : 'None yet'}
          </div>
          <div className="stat-note">
            {latestPayslip
              ? formatMonthYear(latestPayslip.month, latestPayslip.year)
              : 'No payroll generated yet'}
          </div>
          <div style={{ marginTop: '14px' }}>
            <Link to="/employee/payslips" className="btn btn-secondary btn-sm">
              View Payslips
            </Link>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-heading">My Profile & Salary Structure</h2>
        <div className="detail-grid">
          <div>
            <div className="detail-item-label">Full Name</div>
            <div className="detail-item-value">{user.name}</div>
          </div>
          <div>
            <div className="detail-item-label">Employee ID</div>
            <div className="detail-item-value">{user.employeeId}</div>
          </div>
          <div>
            <div className="detail-item-label">Email Address</div>
            <div className="detail-item-value">{user.email}</div>
          </div>
          <div>
            <div className="detail-item-label">Joining Date</div>
            <div className="detail-item-value">
              {user.joiningDate ? new Date(user.joiningDate).toLocaleDateString() : '—'}
            </div>
          </div>
          <div>
            <div className="detail-item-label">Department</div>
            <div className="detail-item-value">{user.department}</div>
          </div>
          <div>
            <div className="detail-item-label">Designation</div>
            <div className="detail-item-value">{user.designation}</div>
          </div>
          <div>
            <div className="detail-item-label">Basic Salary</div>
            <div className="detail-item-value">{formatCurrency(user.basicSalary)}</div>
          </div>
          <div>
            <div className="detail-item-label">HRA & Other Allowance</div>
            <div className="detail-item-value">
              {formatCurrency(user.hra)} + {formatCurrency(user.otherAllowance)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
