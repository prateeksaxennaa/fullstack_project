import { useEffect, useState } from 'react';
import api from '../api';

const PAGE_SIZE = 10;

function formatTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

function getWorkingHoursLabel(record) {
  if (record.workingHours) return record.workingHours;
  if (!record.checkOut) return 'In Progress';
  const diffMs = new Date(record.checkOut).getTime() - new Date(record.checkIn).getTime();
  const totalMinutes = Math.max(0, Math.floor(diffMs / 60000));
  return `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;
}

export default function AdminAttendance() {
  const [records, setRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAttendance(targetPage = page, dateFilter = selectedDate, searchQuery = search) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(targetPage));
      params.set('limit', String(PAGE_SIZE));
      if (dateFilter) params.set('date', dateFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const response = await api.get(`/attendance?${params.toString()}`);
      setRecords(response.data.records || []);
      setTotal(response.data.total || 0);
      setPage(response.data.page || 1);
      setTotalPages(response.data.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance records.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttendance(page, selectedDate, search);
  }, [page, selectedDate, search]);

  function handleDateChange(e) {
    setSelectedDate(e.target.value);
    setPage(1);
  }

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">View daily check-in, check-out, and working hours across employees.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="filter-bar">
          <div className="form-group" style={{ marginBottom: 0, flex: '1 1 240px' }}>
            <label className="form-label" htmlFor="attendance-search">
              Search Employee
            </label>
            <input
              id="attendance-search"
              type="text"
              className="form-control"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by employee name or ID"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: '200px' }}>
            <label className="form-label" htmlFor="filter-date">
              Filter by Date
            </label>
            <input
              id="filter-date"
              type="date"
              className="form-control"
              value={selectedDate}
              onChange={handleDateChange}
            />
          </div>

          {(selectedDate || search) && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSelectedDate('');
                setSearch('');
                setPage(1);
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="loading-state">Loading attendance records...</div>
        ) : records.length === 0 ? (
          <div className="empty-state">No attendance records found for the selected view.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Employee Name</th>
                    <th>Date</th>
                    <th>Check-In</th>
                    <th>Check-Out</th>
                    <th>Working Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record._id}>
                      <td><strong>{record.employeeId?.employeeId || '—'}</strong></td>
                      <td>{record.employeeId?.name || 'Employee'}</td>
                      <td>{record.date}</td>
                      <td>{formatTime(record.checkIn)}</td>
                      <td>{formatTime(record.checkOut)}</td>
                      <td>{getWorkingHoursLabel(record)}</td>
                      <td>
                        <span
                          className={`badge ${
                            record.checkOut ? 'badge-success' : 'badge-warning'
                          }`}
                        >
                          {record.checkOut ? 'Completed' : 'Checked In'}
                        </span>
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
                Page {page} of {totalPages} · {total} attendance record{total === 1 ? '' : 's'}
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
    </div>
  );
}
