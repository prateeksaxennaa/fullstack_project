import { useEffect, useState } from 'react';
import api from '../api';
import StatusBadge from '../components/StatusBadge';
import { formatTime, getKolkataDateString } from '../utils/formatters';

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
        const currentYear = Number(today.slice(0, 4));
        const currentMonth = Number(today.slice(5, 7));

        const [empRes, attTodayRes, attAllRes, leavePendingRes, leaveAllRes, payrollRes] =
          await Promise.all([
            api.get('/employees?limit=1'),
            api.get(`/attendance?date=${today}&limit=1`),
            api.get('/attendance?limit=5'),
            api.get('/leaves?status=pending&limit=1'),
            api.get('/leaves?limit=5'),
            api.get(`/payroll?month=${currentMonth}&year=${currentYear}&limit=1`),
          ]);

        setStats({
          totalEmployees: empRes.data.total || 0,
          presentToday: attTodayRes.data.total || 0,
          pendingLeaves: leavePendingRes.data.total || 0,
          payrollThisMonth: payrollRes.data.total || 0,
        });

        setRecentLeaves((leaveAllRes.data.leaves || []).slice(0, 5));
        setRecentAttendance((attAllRes.data.records || []).slice(0, 5));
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
                        <StatusBadge status={leave.status} />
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
