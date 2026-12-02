import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency } from '../utils/formatters';

export default function AdminEmployeeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function loadEmployee() {
      setLoading(true);
      setError('');
      try {
        const response = await api.get(`/employees/${id}`);
        setEmployee(response.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load employee details.');
      } finally {
        setLoading(false);
      }
    }

    loadEmployee();
  }, [id]);

  async function handleToggleStatus() {
    if (!employee) return;
    setUpdating(true);
    setError('');
    setSuccess('');

    try {
      if (employee.isActive) {
        const response = await api.delete(`/employees/${employee._id}`);
        setEmployee(response.data.employee);
        setSuccess('Employee deactivated successfully.');
      } else {
        const response = await api.put(`/employees/${employee._id}/activate`);
        setEmployee(response.data.employee);
        setSuccess('Employee activated successfully.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update employee status.');
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return <div className="loading-state">Loading employee profile...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{employee ? employee.name : 'Employee Profile'}</h1>
          <p className="page-subtitle">
            {employee
              ? `${employee.designation} · ${employee.department} · ${employee.employeeId}`
              : 'Detailed employee profile and salary structure.'}
          </p>
        </div>
        <div className="table-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin/employees')}
          >
            Back to Employees
          </button>
          {employee && (
            <button
              type="button"
              className={`btn ${employee.isActive ? 'btn-danger' : 'btn-primary'}`}
              disabled={updating}
              onClick={handleToggleStatus}
            >
              {updating
                ? 'Updating...'
                : employee.isActive
                ? 'Deactivate Account'
                : 'Activate Account'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {employee && (
        <div className="card">
          <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h2 className="section-heading" style={{ marginBottom: 0 }}>
              Account & Salary Details
            </h2>
            <StatusBadge
              status={employee.isActive ? 'active' : 'inactive'}
              label={employee.isActive ? 'Active' : 'Inactive'}
            />
          </div>

          <div className="detail-grid">
            <div>
              <div className="detail-item-label">Employee ID</div>
              <div className="detail-item-value">{employee.employeeId}</div>
            </div>
            <div>
              <div className="detail-item-label">Full Name</div>
              <div className="detail-item-value">{employee.name}</div>
            </div>
            <div>
              <div className="detail-item-label">Email</div>
              <div className="detail-item-value">{employee.email}</div>
            </div>
            <div>
              <div className="detail-item-label">Department</div>
              <div className="detail-item-value">{employee.department}</div>
            </div>
            <div>
              <div className="detail-item-label">Designation</div>
              <div className="detail-item-value">{employee.designation}</div>
            </div>
            <div>
              <div className="detail-item-label">Joining Date</div>
              <div className="detail-item-value">
                {employee.joiningDate
                  ? new Date(employee.joiningDate).toLocaleDateString()
                  : '—'}
              </div>
            </div>
            <div>
              <div className="detail-item-label">Basic Salary</div>
              <div className="detail-item-value">{formatCurrency(employee.basicSalary)}</div>
            </div>
            <div>
              <div className="detail-item-label">HRA</div>
              <div className="detail-item-value">{formatCurrency(employee.hra)}</div>
            </div>
            <div>
              <div className="detail-item-label">Other Allowance</div>
              <div className="detail-item-value">{formatCurrency(employee.otherAllowance)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
