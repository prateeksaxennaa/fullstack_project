import { useEffect, useState } from 'react';
import api from '../api';
import StatusBadge from '../components/StatusBadge';
import { formatTime, getKolkataDateString, getWorkingHoursLabel } from '../utils/formatters';

export default function EmployeeAttendance() {
  const [todayDate, setTodayDate] = useState(getKolkataDateString());
  const [todayRecord, setTodayRecord] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadAttendance() {
    try {
      const [todayRes, historyRes] = await Promise.all([
        api.get('/attendance/my/today'),
        api.get('/attendance/my'),
      ]);
      setTodayDate(todayRes.data.date || getKolkataDateString());
      setTodayRecord(todayRes.data.record || null);
      setRecords(historyRes.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance history.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttendance();
  }, []);

  async function handleCheckIn() {
    setError('');
    setSuccess('');
    setActionLoading(true);
    try {
      await api.post('/attendance/check-in');
      setSuccess('Checked in successfully for today.');
      await loadAttendance();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to check in.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCheckOut() {
    setError('');
    setSuccess('');
    setActionLoading(true);
    try {
      await api.post('/attendance/check-out');
      setSuccess('Checked out successfully for today.');
      await loadAttendance();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to check out.');
    } finally {
      setActionLoading(false);
    }
  }

  const todayStatus = !todayRecord
    ? 'Not Checked In'
    : todayRecord.checkOut
    ? 'Completed'
    : 'Checked In';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Attendance</h1>
          <p className="page-subtitle">Record daily check-in/check-out and view working hours.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            flexWrap: 'wrap',
            marginBottom: '18px',
          }}
        >
          <div>
            <div className="stat-label">Today ({todayDate})</div>
            <div style={{ fontSize: '18px', fontWeight: 700 }}>{todayStatus}</div>
          </div>

          <div>
            {!todayRecord && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={actionLoading || loading}
                onClick={handleCheckIn}
              >
                {actionLoading ? 'Checking In...' : 'Check In'}
              </button>
            )}

            {todayRecord && !todayRecord.checkOut && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={actionLoading}
                onClick={handleCheckOut}
              >
                {actionLoading ? 'Checking Out...' : 'Check Out'}
              </button>
            )}

            {todayRecord && todayRecord.checkOut && (
              <span className="badge badge-success">Completed for Today</span>
            )}
          </div>
        </div>

        <div className="detail-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div>
            <div className="detail-item-label">Check-In Time</div>
            <div className="detail-item-value">{formatTime(todayRecord?.checkIn)}</div>
          </div>
          <div>
            <div className="detail-item-label">Check-Out Time</div>
            <div className="detail-item-value">{formatTime(todayRecord?.checkOut)}</div>
          </div>
          <div>
            <div className="detail-item-label">Total Working Hours</div>
            <div className="detail-item-value">{getWorkingHoursLabel(todayRecord)}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-heading">Attendance History</h2>
        {loading ? (
          <div className="loading-state">Loading attendance records...</div>
        ) : records.length === 0 ? (
          <div className="empty-state">No attendance records yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check-In Time</th>
                  <th>Check-Out Time</th>
                  <th>Working Hours</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record._id}>
                    <td>{record.date}</td>
                    <td>{formatTime(record.checkIn)}</td>
                    <td>{formatTime(record.checkOut)}</td>
                    <td>{getWorkingHoursLabel(record)}</td>
                    <td>
                      <StatusBadge
                        status={record.checkOut ? 'completed' : 'checked in'}
                        label={record.checkOut ? 'Completed' : 'Checked In'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
