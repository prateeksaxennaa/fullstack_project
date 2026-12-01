import { useEffect, useState } from 'react';
import api from '../api';
import ConfirmModal from '../components/ConfirmModal';

const PAGE_SIZE = 10;

function formatStatusLabel(status) {
  if (!status) return '';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function AdminLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [pendingAction, setPendingAction] = useState(null);
  const [updating, setUpdating] = useState(false);

  async function loadLeaves(targetPage = page, targetStatus = statusFilter) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(targetPage));
      params.set('limit', String(PAGE_SIZE));
      if (targetStatus !== 'all') {
        params.set('status', targetStatus);
      }

      const response = await api.get(`/leaves?${params.toString()}`);
      setLeaves(response.data.leaves || []);
      setTotal(response.data.total || 0);
      setPage(response.data.page || 1);
      setTotalPages(response.data.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leave requests.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLeaves(page, statusFilter);
  }, [page, statusFilter]);

  function handleFilterChange(e) {
    setStatusFilter(e.target.value);
    setPage(1);
  }

  async function confirmStatusUpdate() {
    if (!pendingAction) return;
    setError('');
    setSuccess('');
    setUpdating(true);

    try {
      await api.put(`/leaves/${pendingAction.leave._id}/status`, {
        status: pendingAction.status,
      });
      setSuccess(
        `Leave request for ${pendingAction.leave.employeeId?.name || 'employee'} ${pendingAction.status}.`
      );
      setPendingAction(null);
      await loadLeaves(page, statusFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update leave request.');
      setPendingAction(null);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Leave Requests</h1>
          <p className="page-subtitle">Review and approve or reject employee leave applications.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="filter-bar">
          <div className="form-group" style={{ marginBottom: 0, minWidth: '200px' }}>
            <label className="form-label" htmlFor="leave-status-filter">
              Filter by Status
            </label>
            <select
              id="leave-status-filter"
              className="form-control"
              value={statusFilter}
              onChange={handleFilterChange}
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading leave requests...</div>
        ) : leaves.length === 0 ? (
          <div className="empty-state">No leave applications found for this filter.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee Name</th>
                    <th>Employee ID</th>
                    <th>Leave Type</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Days</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((leave) => (
                    <tr key={leave._id}>
                      <td><strong>{leave.employeeId?.name || 'Employee'}</strong></td>
                      <td>{leave.employeeId?.employeeId || '—'}</td>
                      <td>{leave.leaveType}</td>
                      <td>{leave.startDate}</td>
                      <td>{leave.endDate}</td>
                      <td>{leave.days}</td>
                      <td>{leave.reason}</td>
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
                          {formatStatusLabel(leave.status)}
                        </span>
                      </td>
                      <td>
                        {leave.status === 'pending' ? (
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setPendingAction({ leave, status: 'approved' })}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => setPendingAction({ leave, status: 'rejected' })}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: '#777777', fontSize: '12px' }}>Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginTop: '18px',
                paddingTop: '14px',
                borderTop: '1px solid #E8E8E3',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: '13px', color: '#777777' }}>
                Page {page} of {totalPages} · {total} leave request{total === 1 ? '' : 's'}
              </div>
              <div className="table-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {pendingAction && (
        <ConfirmModal
          title={pendingAction.status === 'approved' ? 'Approve Leave Request' : 'Reject Leave Request'}
          message={`Are you sure you want to mark ${
            pendingAction.leave.employeeId?.name || 'this employee'
          }'s ${pendingAction.leave.leaveType} request (${pendingAction.leave.days} day${
            pendingAction.leave.days === 1 ? '' : 's'
          }) as ${pendingAction.status}?`}
          confirmLabel={pendingAction.status === 'approved' ? 'Approve' : 'Reject'}
          onConfirm={confirmStatusUpdate}
          onCancel={() => setPendingAction(null)}
          loading={updating}
        />
      )}
    </div>
  );
}
