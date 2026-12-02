import { useCallback, useEffect, useState } from 'react';
import api from '../api';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import { useSocket } from '../context/SocketContext';

const PAGE_SIZE = 10;

export default function AdminLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [pendingAction, setPendingAction] = useState(null);
  const [updating, setUpdating] = useState(false);

  const { leaveUpdateTick } = useSocket();

  const loadLeaves = useCallback(
    async (targetPage = page, targetStatus = statusFilter, targetSearch = search) => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        params.set('page', String(targetPage));
        params.set('limit', String(PAGE_SIZE));
        if (targetStatus !== 'all') {
          params.set('status', targetStatus);
        }
        if (targetSearch.trim()) {
          params.set('search', targetSearch.trim());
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
    },
    [page, statusFilter, search]
  );

  useEffect(() => {
    loadLeaves(page, statusFilter, search);
  }, [page, statusFilter, search, leaveUpdateTick, loadLeaves]);

  function handleFilterChange(e) {
    setStatusFilter(e.target.value);
    setPage(1);
  }

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  const handlePageChange = useCallback((nextPage) => {
    setPage(nextPage);
  }, []);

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
      await loadLeaves(page, statusFilter, search);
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
          <div className="form-group" style={{ marginBottom: 0, flex: '1 1 240px' }}>
            <label className="form-label" htmlFor="leave-search">
              Search Employee
            </label>
            <input
              id="leave-search"
              type="text"
              className="form-control"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by employee name or ID"
            />
          </div>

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
              <option value="cancelled">Cancelled</option>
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
                      <td>
                        <strong>{leave.employeeId?.name || 'Employee'}</strong>
                      </td>
                      <td>{leave.employeeId?.employeeId || '—'}</td>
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
                          <span style={{ color: '#777777', fontSize: '12px' }}>
                            {leave.status === 'cancelled' ? 'Cancelled' : 'Reviewed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              itemLabel="leave request"
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>

      {pendingAction && (
        <ConfirmModal
          title={
            pendingAction.status === 'approved' ? 'Approve Leave Request' : 'Reject Leave Request'
          }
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
