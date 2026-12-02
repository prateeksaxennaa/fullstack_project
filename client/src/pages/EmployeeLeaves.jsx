import { useCallback, useEffect, useState } from 'react';
import api from '../api';
import ConfirmModal from '../components/ConfirmModal';
import StatusBadge from '../components/StatusBadge';
import { useSocket } from '../context/SocketContext';
import { getKolkataDateString } from '../utils/formatters';

const LEAVE_TYPES = ['Casual Leave', 'Sick Leave', 'Paid Leave', 'Unpaid Leave'];

export default function EmployeeLeaves() {
  const initialYear = Number(getKolkataDateString().slice(0, 4));

  const [leaves, setLeaves] = useState([]);
  const [balances, setBalances] = useState(null);
  const [balanceYear, setBalanceYear] = useState(initialYear);
  const [loading, setLoading] = useState(true);

  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [cancellingLeave, setCancellingLeave] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { leaveUpdateTick } = useSocket();

  const loadLeaveData = useCallback(async () => {
    try {
      const [historyRes, balanceRes] = await Promise.all([
        api.get('/leaves/my'),
        api.get('/leaves/my/balance'),
      ]);
      setLeaves(historyRes.data || []);
      setBalances(balanceRes.data.balances || null);
      if (balanceRes.data.year) {
        setBalanceYear(balanceRes.data.year);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leave information.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaveData();
  }, [loadLeaveData, leaveUpdateTick]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    setError('');
    setSuccess('');

    if (!startDate || !endDate || !reason.trim()) {
      setError('Please fill in start date, end date, and reason.');
      return;
    }

    const today = getKolkataDateString();
    if (startDate < today) {
      setError('Start date cannot be in the past.');
      return;
    }

    if (endDate < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/leaves', {
        leaveType,
        startDate,
        endDate,
        reason: reason.trim(),
      });
      setSuccess('Leave request submitted successfully.');
      setLeaveType('Casual Leave');
      setStartDate('');
      setEndDate('');
      setReason('');
      await loadLeaveData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit leave request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmCancelLeave() {
    if (!cancellingLeave) return;
    setCancelling(true);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/leaves/${cancellingLeave._id}`);
      setSuccess('Pending leave request cancelled.');
      setCancellingLeave(null);
      await loadLeaveData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel leave request.');
      setCancellingLeave(null);
    } finally {
      setCancelling(false);
    }
  }

  const todayMin = getKolkataDateString();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Leaves</h1>
          <p className="page-subtitle">
            View {balanceYear} leave balances (demo policy, calendar days), apply for leave, and track status.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        {['Casual Leave', 'Sick Leave', 'Paid Leave'].map((type) => {
          const info = balances?.[type];
          return (
            <div className="stat-card" key={type}>
              <div className="stat-label">{type} Available</div>
              <div className="stat-value">{info ? info.remaining : '—'}</div>
              <div className="stat-note">
                {info
                  ? `${info.used} approved · ${info.pending || 0} pending · ${info.allowance} total (${balanceYear})`
                  : 'Loading balance...'}
              </div>
            </div>
          );
        })}
      </div>

      <div className="split-grid">
        <div className="card">
          <h2 className="section-heading">Apply for Leave</h2>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="leave-type">
                  Leave Type
                </label>
                <select
                  id="leave-type"
                  className="form-control"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                >
                  {LEAVE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="start-date">
                  Start Date
                </label>
                <input
                  id="start-date"
                  type="date"
                  min={todayMin}
                  className="form-control"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="end-date">
                  End Date
                </label>
                <input
                  id="end-date"
                  type="date"
                  min={startDate || todayMin}
                  className="form-control"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              <div className="form-group full-width">
                <label className="form-label" htmlFor="leave-reason">
                  Reason
                </label>
                <textarea
                  id="leave-reason"
                  rows="3"
                  className="form-control"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Briefly state the reason for leave"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="section-heading">Leave History</h2>
          {loading ? (
            <div className="loading-state">Loading your leave applications...</div>
          ) : leaves.length === 0 ? (
            <div className="empty-state">You have not applied for any leave yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Leave Type</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Days</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((leave) => (
                    <tr key={leave._id}>
                      <td>{leave.leaveType}</td>
                      <td>{leave.startDate}</td>
                      <td>{leave.endDate}</td>
                      <td>{leave.days}</td>
                      <td>{leave.reason}</td>
                      <td>
                        <StatusBadge status={leave.status} />
                      </td>
                      <td>
                        {leave.status === 'pending' ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setCancellingLeave(leave)}
                          >
                            Cancel
                          </button>
                        ) : (
                          <span style={{ color: '#777777', fontSize: '12px' }}>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {cancellingLeave && (
        <ConfirmModal
          title="Cancel Leave Request"
          message={`Cancel your pending ${cancellingLeave.leaveType} request (${cancellingLeave.startDate} to ${cancellingLeave.endDate})?`}
          confirmLabel="Cancel Leave"
          onConfirm={confirmCancelLeave}
          onCancel={() => setCancellingLeave(null)}
          loading={cancelling}
        />
      )}
    </div>
  );
}
