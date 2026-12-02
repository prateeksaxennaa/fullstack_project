import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api';
import PayslipModal from '../components/PayslipModal';
import { useSocket } from '../context/SocketContext';
import { formatCurrency, formatMonthYear } from '../utils/formatters';

export default function EmployeePayslips() {
  const [payslips, setPayslips] = useState([]);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingPayslip, setLoadingPayslip] = useState(false);
  const [error, setError] = useState('');

  const { payrollUpdateTick } = useSocket();

  const loadPayslips = useCallback(async () => {
    try {
      const response = await api.get('/payroll/my');
      setPayslips(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payslips.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayslips();
  }, [loadPayslips, payrollUpdateTick]);

  const totals = useMemo(() => {
    return payslips.reduce(
      (acc, item) => {
        acc.gross += Number(item.grossSalary || 0);
        acc.net += Number(item.netSalary || 0);
        return acc;
      },
      { gross: 0, net: 0 }
    );
  }, [payslips]);

  async function handleOpenPayslip(id) {
    setError('');
    setLoadingPayslip(true);
    try {
      const response = await api.get(`/payroll/${id}`);
      setSelectedPayslip(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to open payslip.');
    } finally {
      setLoadingPayslip(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Payslips</h1>
          <p className="page-subtitle">View and print or save your monthly salary payslips.</p>
        </div>
        {payslips.length > 0 && (
          <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
            Total Received ({payslips.length}): <strong>{formatCurrency(totals.net)}</strong>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <div className="loading-state">Loading payslips...</div>
        ) : payslips.length === 0 ? (
          <div className="empty-state">No payslips have been generated for your account yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Salary Month</th>
                  <th>Working Days</th>
                  <th>Gross Salary</th>
                  <th>Total Deductions</th>
                  <th>Net Salary</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payslips.map((item) => {
                  const totalDeductions =
                    Number(item.unpaidLeaveDeduction || 0) + Number(item.otherDeductions || 0);
                  return (
                    <tr key={item._id}>
                      <td>
                        <strong>{formatMonthYear(item.month, item.year)}</strong>
                      </td>
                      <td>{item.workingDays}</td>
                      <td>{formatCurrency(item.grossSalary)}</td>
                      <td>{formatCurrency(totalDeductions)}</td>
                      <td>
                        <strong>{formatCurrency(item.netSalary)}</strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={loadingPayslip}
                          onClick={() => handleOpenPayslip(item._id)}
                        >
                          View & Print Payslip
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PayslipModal payslip={selectedPayslip} onClose={() => setSelectedPayslip(null)} />
    </div>
  );
}
