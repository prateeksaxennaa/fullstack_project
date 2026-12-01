import { useEffect, useState } from 'react';
import api from '../api';
import ConfirmModal from '../components/ConfirmModal';
import { formatCurrency } from '../components/PayslipModal';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  department: '',
  designation: '',
  joiningDate: '',
  basicSalary: '',
  hra: '',
  otherAllowance: '',
};

const PAGE_SIZE = 5;

export default function AdminEmployees() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [cacheStatus, setCacheStatus] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [deactivatingEmployee, setDeactivatingEmployee] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  async function loadEmployees(targetPage = page, targetSearch = search, targetDept = departmentFilter) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(targetPage));
      params.set('limit', String(PAGE_SIZE));
      if (targetSearch.trim()) {
        params.set('search', targetSearch.trim());
      }
      if (targetDept && targetDept !== 'All') {
        params.set('department', targetDept);
      }

      const response = await api.get(`/employees?${params.toString()}`);
      setEmployees(response.data.employees || []);
      setTotal(response.data.total || 0);
      setPage(response.data.page || 1);
      setTotalPages(response.data.totalPages || 1);
      setDepartments(response.data.departments || []);
      setCacheStatus(response.headers?.['x-cache'] || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load employees.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees(page, search, departmentFilter);
  }, [page, search, departmentFilter]);

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  function handleDepartmentChange(e) {
    setDepartmentFilter(e.target.value);
    setPage(1);
  }

  function openAddModal() {
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setFormError('');
    setShowFormModal(true);
  }

  function openEditModal(emp) {
    setEditingId(emp._id);
    setFormData({
      name: emp.name,
      email: emp.email,
      password: '',
      department: emp.department,
      designation: emp.designation,
      joiningDate: emp.joiningDate ? emp.joiningDate.slice(0, 10) : '',
      basicSalary: String(emp.basicSalary),
      hra: String(emp.hra),
      otherAllowance: String(emp.otherAllowance),
    });
    setFormError('');
    setShowFormModal(true);
  }

  async function openViewModal(employeeId) {
    setLoadingDetails(true);
    setError('');
    try {
      const response = await api.get(`/employees/${employeeId}`);
      setViewingEmployee(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load employee details.');
    } finally {
      setLoadingDetails(false);
    }
  }

  function handleFieldChange(e) {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSuccess('');

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      (!editingId && !formData.password) ||
      !formData.department.trim() ||
      !formData.designation.trim() ||
      !formData.joiningDate
    ) {
      setFormError('Please fill in all required fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (!editingId && formData.password.length < 6) {
      setFormError('Initial password must be at least 6 characters long.');
      return;
    }

    if (editingId && formData.password.trim() && formData.password.trim().length < 6) {
      setFormError('New password must be at least 6 characters long.');
      return;
    }

    const basic = Number(formData.basicSalary);
    const hra = Number(formData.hra);
    const allowance = Number(formData.otherAllowance);

    if (
      formData.basicSalary === '' ||
      formData.hra === '' ||
      formData.otherAllowance === '' ||
      Number.isNaN(basic) ||
      basic < 0 ||
      Number.isNaN(hra) ||
      hra < 0 ||
      Number.isNaN(allowance) ||
      allowance < 0
    ) {
      setFormError('Basic salary, HRA, and other allowance must be 0 or greater.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const payload = { ...formData };
        if (!payload.password.trim()) {
          delete payload.password;
        }
        await api.put(`/employees/${editingId}`, payload);
        setSuccess('Employee details updated.');
        setShowFormModal(false);
        await loadEmployees(page, search, departmentFilter);
      } else {
        await api.post('/employees', formData);
        setSuccess('New employee added successfully.');
        setShowFormModal(false);
        setPage(1);
        await loadEmployees(1, search, departmentFilter);
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save employee.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeactivate() {
    if (!deactivatingEmployee) return;
    setDeactivating(true);
    setError('');
    setSuccess('');

    try {
      await api.delete(`/employees/${deactivatingEmployee._id}`);
      setSuccess(`${deactivatingEmployee.name} has been deactivated.`);
      setDeactivatingEmployee(null);
      await loadEmployees(page, search, departmentFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to deactivate employee.');
    } finally {
      setDeactivating(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">Manage employee directory, roles, and salary structures.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          Add Employee
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="filter-bar">
          <div className="form-group" style={{ marginBottom: 0, flex: '1 1 240px' }}>
            <label className="form-label" htmlFor="employee-search">
              Search Employees
            </label>
            <input
              id="employee-search"
              type="text"
              className="form-control"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by name, email, or employee ID"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: '200px' }}>
            <label className="form-label" htmlFor="department-filter">
              Department
            </label>
            <select
              id="department-filter"
              className="form-control"
              value={departmentFilter}
              onChange={handleDepartmentChange}
            >
              <option value="All">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading employees...</div>
        ) : employees.length === 0 ? (
          <div className="empty-state">No active employees match your search or filter.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Employee Name</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th>Joining Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <strong>{emp.employeeId}</strong>
                      </td>
                      <td>
                        <div>{emp.name}</div>
                        <div style={{ fontSize: '12px', color: '#777777' }}>{emp.email}</div>
                      </td>
                      <td>{emp.department}</td>
                      <td>{emp.designation}</td>
                      <td>
                        {emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString() : '—'}
                      </td>
                      <td>
                        <span className={`badge ${emp.isActive ? 'badge-success' : 'badge-neutral'}`}>
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={loadingDetails}
                            onClick={() => openViewModal(emp._id)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(emp)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeactivatingEmployee(emp)}
                          >
                            Deactivate
                          </button>
                        </div>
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
                Page {page} of {totalPages} · {total} active employee{total === 1 ? '' : 's'}
                {cacheStatus ? ` · Cache: ${cacheStatus}` : ''}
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

      {/* Add / Edit Employee Modal */}
      {showFormModal && (
        <div className="modal-backdrop">
          <div className="modal-card modal-card-wide">
            <div className="modal-header">
              <h3 className="modal-title">{editingId ? 'Edit Employee' : 'Add Employee'}</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowFormModal(false)}
              >
                Close
              </button>
            </div>

            {formError && <div className="alert alert-error">{formError}</div>}

            <form onSubmit={handleFormSubmit} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    name="name"
                    className="form-control"
                    value={formData.name}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    name="email"
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {editingId ? 'New Password (Optional)' : 'Initial Password'}
                  </label>
                  <input
                    name="password"
                    type="password"
                    className="form-control"
                    value={formData.password}
                    onChange={handleFieldChange}
                    placeholder={
                      editingId ? 'Leave blank to keep current' : 'Minimum 6 characters'
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Joining Date</label>
                  <input
                    name="joiningDate"
                    type="date"
                    className="form-control"
                    value={formData.joiningDate}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    name="department"
                    className="form-control"
                    value={formData.department}
                    onChange={handleFieldChange}
                    placeholder="e.g. Engineering"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Designation</label>
                  <input
                    name="designation"
                    className="form-control"
                    value={formData.designation}
                    onChange={handleFieldChange}
                    placeholder="e.g. Software Developer"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Basic Salary</label>
                  <input
                    name="basicSalary"
                    type="number"
                    min="0"
                    className="form-control"
                    value={formData.basicSalary}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">HRA</label>
                  <input
                    name="hra"
                    type="number"
                    min="0"
                    className="form-control"
                    value={formData.hra}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Other Allowance</label>
                  <input
                    name="otherAllowance"
                    type="number"
                    min="0"
                    className="form-control"
                    value={formData.otherAllowance}
                    onChange={handleFieldChange}
                  />
                </div>
              </div>

              <div className="form-actions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowFormModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Employee Details Modal */}
      {viewingEmployee && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Employee Details</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setViewingEmployee(null)}
              >
                Close
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <div className="detail-item-label">Employee ID</div>
                <div className="detail-item-value">{viewingEmployee.employeeId}</div>
              </div>
              <div>
                <div className="detail-item-label">Status</div>
                <div className="detail-item-value">
                  {viewingEmployee.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>
              <div>
                <div className="detail-item-label">Full Name</div>
                <div className="detail-item-value">{viewingEmployee.name}</div>
              </div>
              <div>
                <div className="detail-item-label">Email</div>
                <div className="detail-item-value">{viewingEmployee.email}</div>
              </div>
              <div>
                <div className="detail-item-label">Department</div>
                <div className="detail-item-value">{viewingEmployee.department}</div>
              </div>
              <div>
                <div className="detail-item-label">Designation</div>
                <div className="detail-item-value">{viewingEmployee.designation}</div>
              </div>
              <div>
                <div className="detail-item-label">Joining Date</div>
                <div className="detail-item-value">
                  {viewingEmployee.joiningDate
                    ? new Date(viewingEmployee.joiningDate).toLocaleDateString()
                    : '—'}
                </div>
              </div>
              <div>
                <div className="detail-item-label">Basic Salary</div>
                <div className="detail-item-value">
                  {formatCurrency(viewingEmployee.basicSalary)}
                </div>
              </div>
              <div>
                <div className="detail-item-label">HRA</div>
                <div className="detail-item-value">{formatCurrency(viewingEmployee.hra)}</div>
              </div>
              <div>
                <div className="detail-item-label">Other Allowance</div>
                <div className="detail-item-value">
                  {formatCurrency(viewingEmployee.otherAllowance)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Deactivation Modal */}
      {deactivatingEmployee && (
        <ConfirmModal
          title="Deactivate Employee"
          message={`Are you sure you want to deactivate ${deactivatingEmployee.name} (${deactivatingEmployee.employeeId})? Their historical records will be preserved, and they will no longer be able to log in.`}
          confirmLabel="Deactivate"
          onConfirm={confirmDeactivate}
          onCancel={() => setDeactivatingEmployee(null)}
          loading={deactivating}
        />
      )}
    </div>
  );
}
