import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';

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
  const [statusFilter, setStatusFilter] = useState('active');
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

  const [statusActionEmployee, setStatusActionEmployee] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const navigate = useNavigate();

  const loadEmployees = useCallback(
    async (
      targetPage = page,
      targetSearch = search,
      targetDept = departmentFilter,
      targetStatus = statusFilter
    ) => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        params.set('page', String(targetPage));
        params.set('limit', String(PAGE_SIZE));
        params.set('status', targetStatus);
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
    },
    [page, search, departmentFilter, statusFilter]
  );

  useEffect(() => {
    loadEmployees(page, search, departmentFilter, statusFilter);
  }, [page, search, departmentFilter, statusFilter, loadEmployees]);

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  function handleDepartmentChange(e) {
    setDepartmentFilter(e.target.value);
    setPage(1);
  }

  function handleStatusChange(e) {
    setStatusFilter(e.target.value);
    setPage(1);
  }

  const handlePageChange = useCallback((nextPage) => {
    setPage(nextPage);
  }, []);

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
        await loadEmployees(page, search, departmentFilter, statusFilter);
      } else {
        await api.post('/employees', formData);
        setSuccess('New employee added successfully.');
        setShowFormModal(false);
        setPage(1);
        await loadEmployees(1, search, departmentFilter, statusFilter);
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save employee.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmStatusChange() {
    if (!statusActionEmployee) return;
    setUpdatingStatus(true);
    setError('');
    setSuccess('');

    const { employee, action } = statusActionEmployee;

    try {
      if (action === 'deactivate') {
        await api.delete(`/employees/${employee._id}`);
        setSuccess(`${employee.name} has been deactivated.`);
      } else {
        await api.put(`/employees/${employee._id}/activate`);
        setSuccess(`${employee.name} has been activated.`);
      }
      setStatusActionEmployee(null);
      await loadEmployees(page, search, departmentFilter, statusFilter);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} employee.`);
      setStatusActionEmployee(null);
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">Manage employee directory, roles, activations, and salary structures.</p>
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

          <div className="form-group" style={{ marginBottom: 0, minWidth: '180px' }}>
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

          <div className="form-group" style={{ marginBottom: 0, minWidth: '190px' }}>
            <label className="form-label" htmlFor="status-filter">
              Account Status
            </label>
            <select
              id="status-filter"
              className="form-control"
              value={statusFilter}
              onChange={handleStatusChange}
            >
              <option value="active">Active Only</option>
              <option value="inactive">Inactive / Pending</option>
              <option value="all">All Accounts</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading employees...</div>
        ) : employees.length === 0 ? (
          <div className="empty-state">No employees match your search or filter.</div>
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
                        <StatusBadge
                          status={emp.isActive ? 'active' : 'inactive'}
                          label={emp.isActive ? 'Active' : 'Inactive'}
                        />
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => navigate(`/admin/employees/${emp._id}`)}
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
                          {emp.isActive ? (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() =>
                                setStatusActionEmployee({ employee: emp, action: 'deactivate' })
                              }
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                setStatusActionEmployee({ employee: emp, action: 'activate' })
                              }
                            >
                              Activate
                            </button>
                          )}
                        </div>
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
              itemLabel="employee"
              extraInfo={cacheStatus ? `Cache: ${cacheStatus}` : ''}
              onPageChange={handlePageChange}
            />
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

      {/* Confirm Deactivation / Activation Modal */}
      {statusActionEmployee && (
        <ConfirmModal
          title={
            statusActionEmployee.action === 'deactivate'
              ? 'Deactivate Employee'
              : 'Activate Employee'
          }
          message={
            statusActionEmployee.action === 'deactivate'
              ? `Are you sure you want to deactivate ${statusActionEmployee.employee.name} (${statusActionEmployee.employee.employeeId})? Their historical records will be preserved, and they will no longer be able to log in.`
              : `Activate ${statusActionEmployee.employee.name} (${statusActionEmployee.employee.employeeId}) so they can sign in and access the Employee Portal?`
          }
          confirmLabel={statusActionEmployee.action === 'deactivate' ? 'Deactivate' : 'Activate'}
          onConfirm={confirmStatusChange}
          onCancel={() => setStatusActionEmployee(null)}
          loading={updatingStatus}
        />
      )}
    </div>
  );
}
