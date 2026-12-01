import { useEffect, useState } from 'react';
import api from '../api';

function getKolkataDateString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    pendingLeaves: 0,
    payrollThisMonth: 0,
  });
  const [recentLeaves, setRecentLeaves] = useState([]);
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadOverview() {
      try {
        const today = getKolkataDateString();
        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        const [empRes, attTodayRes, attAllRes, leavePendingRes, leaveAllRes, payrollRes] =
          await Promise.all([
            api.get('/employees?limit=1'),
            api.get(`/attendance?date=${today}&limit=1`),
            api.get('/attendance?limit=5'),
            api.get('/leaves?status=pending&limit=1'),
            api.get('/leaves?limit=5'),
            api.get(`/payroll?month=${currentMonth}&year=${currentYear}&limit=1`),
          ]);

        const totalEmployees =
          typeof empRes.data.total === 'number'
            ? empRes.data.total
            : (empRes.data.employees || empRes.data || []).filter((emp) => emp.isActive).length;

        const presentToday =
          typeof attTodayRes.data.total === 'number'
            ? attTodayRes.data.total
            : (attTodayRes.data.records || attTodayRes.data || []).length;

        const attendanceList = Array.isArray(attAllRes.data)
          ? attAllRes.data
          : attAllRes.data.records || [];

        const leavesList = Array.isArray(leaveAllRes.data)
          ? leaveAllRes.data
          : leaveAllRes.data.leaves || [];

        const pendingLeavesCount =
          typeof leavePendingRes.data.total === 'number'
            ? leavePendingRes.data.total
            : leavesList.filter((item) => item.status === 'pending').length;

        const payrollThisMonthCount =
          typeof payrollRes.data.total === 'number'
            ? payrollRes.data.total
            : (payrollRes.data.payrolls || payrollRes.data || []).filter(
                (item) => item.month === currentMonth && item.year === currentYear
              ).length;

        setStats({
          totalEmployees,
          presentToday,
          pendingLeaves: pendingLeavesCount,
          payrollThisMonth: payrollThisMonthCount,
        });

        setRecentLeaves(leavesList.slice(0, 5));
        setRecentAttendance(attendanceList.slice(0, 5));
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard overview.');
      } finally {
        setLoading(false);
      }
    }

    loadOverview();
  }, []);

  if (loading) {
    return <div className="loading-state">Loading overview...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-subtitle">Company-wide HR, attendance, leave, and payroll summary.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Employees</div>
          <div className="stat-value">{stats.totalEmployees}</div>
          <div className="stat-note">Active staff members</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Present Today</div>
          <div className="stat-value">{stats.presentToday}</div>
          <div className="stat-note">Checked in today</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Leave Requests</div>
          <div className="stat-value">{stats.pendingLeaves}</div>
          <div className="stat-note">Awaiting review</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Payroll This Month</div>
          <div className="stat-value">{stats.payrollThisMonth}</div>
          <div className="stat-note">Payslips generated</div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <h2 className="section-heading">Recent Leave Applications</h2>
          {recentLeaves.length === 0 ? (
            <div className="empty-state">No leave applications found.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLeaves.map((leave) => (
                    <tr key={leave._id}>
                      <td>{leave.employeeId?.name || 'Employee'}</td>
                      <td>{leave.leaveType}</td>
                      <td>
                        {leave.startDate} - {leave.endDate}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            leave.status === 'approved'
                              ? 'badge-success'
                              : leave.status === 'rejected'
                              ? 'badge-danger'
                              : 'badge-warning'
                          }`}
                        >
                          {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="section-heading">Recent Attendance Records</h2>
          {recentAttendance.length === 0 ? (
            <div className="empty-state">No attendance records found.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Date</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttendance.map((record) => (
                    <tr key={record._id}>
                      <td>{record.employeeId?.name || 'Employee'}</td>
                      <td>{record.date}</td>
                      <td>{formatTime(record.checkIn)}</td>
                      <td>{formatTime(record.checkOut)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
