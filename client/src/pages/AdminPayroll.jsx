import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api';
import Pagination from '../components/Pagination';
import PayslipModal from '../components/PayslipModal';
import {
  formatCurrency,
  formatMonthYear,
  getDaysInMonth,
  getKolkataDateString,
} from '../utils/formatters';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

const PAGE_SIZE = 10;

export default function AdminPayroll() {
  const today = getKolkataDateString();
  const initialYear = Number(today.slice(0, 4));
  const initialMonth = Number(today.slice(5, 7));

  const [employees, setEmployees] = useState([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [payrolls, setPayrolls] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [month, setMonth] = useState(String(initialMonth));
  const [year, setYear] = useState(String(initialYear));
  const [workingDays, setWorkingDays] = useState(
    String(getDaysInMonth(initialMonth, initialYear))
  );
  const [bonus, setBonus] = useState('0');
  const [otherDeductions, setOtherDeductions] = useState('0');

  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedPayslip, setSelectedPayslip] = useState(null);

  async function loadEmployees() {
    const empRes = await api.get('/employees/options');
    const activeEmployees = empRes.data.employees || [];
    setEmployees(activeEmployees);
    if (activeEmployees.length > 0 && !selectedEmpId) {
      setSelectedEmpId(activeEmployees[0]._id);
    }
  }

  async function loadPayrolls(
    targetPage = page,
    targetMonth = filterMonth,
    targetYear = filterYear,
    targetSearch = historySearch
  ) {
    const params = new URLSearchParams();
    params.set('page', String(targetPage));
    params.set('limit', String(PAGE_SIZE));
    if (targetMonth) params.set('month', targetMonth);
    if (targetYear) params.set('year', targetYear);
    if (targetSearch.trim()) params.set('search', targetSearch.trim());

    const payRes = await api.get(`/payroll?${params.toString()}`);
    setPayrolls(payRes.data.payrolls || []);
    setTotal(payRes.data.total || 0);
    setPage(payRes.data.page || 1);
    setTotalPages(payRes.data.totalPages || 1);
  }

  useEffect(() => {
    async function init() {
      try {
        await Promise.all([loadEmployees(), loadPayrolls(1, '', '', '')]);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load payroll data.');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!loading) {
      loadPayrolls(page, filterMonth, filterYear, historySearch).catch((err) => {
        setError(err.response?.data?.message || 'Failed to filter payroll records.');
      });
    }
  }, [page, filterMonth, filterYear, historySearch]);

  const filteredEmployees = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();
    if (!query) return employees;
    return employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(query) ||
        emp.employeeId.toLowerCase().includes(query) ||
        emp.department.toLowerCase().includes(query)
    );
  }, [employees, employeeSearch]);

  // Derived page summary from already-loaded payroll rows
  const pageSummary = useMemo(() => {
    return payrolls.reduce(
      (acc, item) => {
        acc.totalGross += Number(item.grossSalary || 0);
        acc.totalNet += Number(item.netSalary || 0);
        return acc;
      },
      { totalGross: 0, totalNet: 0 }
    );
  }, [payrolls]);

  function resetPreview(setter) {
    return (e) => {
      setter(e.target.value);
      setPreview(null);
      setError('');
    };
  }

  function handlePeriodChange(nextMonth, nextYear) {
    setPreview(null);
    setError('');
    const parsedYear = Number(nextYear);
    if (parsedYear >= 2000 && parsedYear <= 2100) {
      const daysInSelected = getDaysInMonth(nextMonth, parsedYear);
      if (daysInSelected) {
        setWorkingDays(String(daysInSelected));
      }
    }
  }

  const handlePageChange = useCallback((nextPage) => {
    setPage(nextPage);
  }, []);

  async function handleCalculatePreview(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedEmpId) {
      setError('Please select an employee.');
      return;
    }

    const parsedMonth = Number(month);
    const parsedYear = Number(year);
    const parsedWorkingDays = Number(workingDays);
    const parsedBonus = Number(bonus);
    const parsedOtherDeductions = Number(otherDeductions);
    const maxDays = getDaysInMonth(parsedMonth, parsedYear);

    if (!parsedWorkingDays || parsedWorkingDays < 1 || parsedWorkingDays > maxDays) {
      setError(`Working days must be between 1 and ${maxDays} for the selected month.`);
      return;
    }

    if (
      Number.isNaN(parsedBonus) ||
      parsedBonus < 0 ||
      Number.isNaN(parsedOtherDeductions) ||
      parsedOtherDeductions < 0
    ) {
      setError('Bonus and other deductions must be 0 or greater.');
      return;
    }

    setPreviewing(true);
    try {
      const response = await api.post('/payroll/preview', {
        employeeId: selectedEmpId,
        month: parsedMonth,
        year: parsedYear,
        workingDays: parsedWorkingDays,
        bonus: parsedBonus,
        otherDeductions: parsedOtherDeductions,
      });
      setPreview(response.data);
    } catch (err) {
      setPreview(null);
      setError(err.response?.data?.message || 'Failed to calculate payroll preview.');
    } finally {
      setPreviewing(false);
    }
  }

  async function handleGeneratePayroll() {
    if (!preview) return;
    setError('');
    setSuccess('');
    setGenerating(true);

    try {
      await api.post('/payroll/generate', {
        employeeId: selectedEmpId,
        month: Number(month),
        year: Number(year),
        workingDays: Number(workingDays),
        bonus: Number(bonus),
        otherDeductions: Number(otherDeductions),
      });

      setSuccess('Monthly payroll generated successfully.');
      setPreview(null);
      setBonus('0');
      setOtherDeductions('0');
      setPage(1);
      await loadPayrolls(1, filterMonth, filterYear, historySearch);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate payroll.');
    } finally {
      setGenerating(false);
    }
  }

  if (loading) {
    return <div className="loading-state">Loading payroll module...</div>;
  }

  const maxWorkingDays = getDaysInMonth(Number(month), Number(year)) || 31;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Payroll</h1>
          <p className="page-subtitle">
            Preview monthly salary calculations (with approved unpaid leave deductions) and generate payslips.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="split-grid">
        <div className="card">
          <h2 className="section-heading">Calculate & Generate Payroll</h2>
          {employees.length === 0 ? (
            <div className="empty-state">Add an active employee first to generate payroll.</div>
          ) : (
            <form onSubmit={handleCalculatePreview} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="payroll-emp-search">
                  Quick Filter Employee List
                </label>
                <input
                  id="payroll-emp-search"
                  type="text"
                  className="form-control"
                  value={employeeSearch}
                  onChange={(e) => {
                    const nextQuery = e.target.value;
                    setEmployeeSearch(nextQuery);
                    const normalized = nextQuery.trim().toLowerCase();
                    const matches = employees.filter(
                      (emp) =>
                        !normalized ||
                        emp.name.toLowerCase().includes(normalized) ||
                        emp.employeeId.toLowerCase().includes(normalized) ||
                        emp.department.toLowerCase().includes(normalized)
                    );
                    if (matches.length === 0) {
                      setSelectedEmpId('');
                      setPreview(null);
                    } else if (!matches.some((m) => m._id === selectedEmpId)) {
                      setSelectedEmpId(matches[0]._id);
                      setPreview(null);
                    }
                  }}
                  placeholder="Type name, dept, or EMP ID to narrow dropdown"
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="payroll-employee">
                    Employee
                  </label>
                  <select
                    id="payroll-employee"
                    className="form-control"
                    value={selectedEmpId}
                    onChange={resetPreview(setSelectedEmpId)}
                  >
                    {filteredEmployees.length === 0 ? (
                      <option value="">No matching employees</option>
                    ) : (
                      filteredEmployees.map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.employeeId} — {emp.name} ({emp.department})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="payroll-month">
                    Salary Month
                  </label>
                  <select
                    id="payroll-month"
                    className="form-control"
                    value={month}
                    onChange={(e) => {
                      setMonth(e.target.value);
                      handlePeriodChange(e.target.value, year);
                    }}
                  >
                    {MONTHS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="payroll-year">
                    Salary Year
                  </label>
                  <input
                    id="payroll-year"
                    type="number"
                    min="2000"
                    max="2100"
                    className="form-control"
                    value={year}
                    onChange={(e) => {
                      setYear(e.target.value);
                      handlePeriodChange(month, e.target.value);
                    }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="payroll-working-days">
                    Total Working Days (1–{maxWorkingDays})
                  </label>
                  <input
                    id="payroll-working-days"
                    type="number"
                    min="1"
                    max={maxWorkingDays}
                    className="form-control"
                    value={workingDays}
                    onChange={resetPreview(setWorkingDays)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="payroll-bonus">
                    Bonus
                  </label>
                  <input
                    id="payroll-bonus"
                    type="number"
                    min="0"
                    className="form-control"
                    value={bonus}
                    onChange={resetPreview(setBonus)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="payroll-deductions">
                    Other Deductions
                  </label>
                  <input
                    id="payroll-deductions"
                    type="number"
                    min="0"
                    className="form-control"
                    value={otherDeductions}
                    onChange={resetPreview(setOtherDeductions)}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-secondary" disabled={previewing}>
                {previewing ? 'Calculating...' : 'Calculate Preview'}
              </button>
            </form>
          )}

          {preview && (
            <div style={{ marginTop: '20px' }}>
              {preview.alreadyGenerated && (
                <div className="alert alert-error">
                  Payroll has already been generated for {preview.employeeName} for{' '}
                  {formatMonthYear(preview.month, preview.year)}.
                </div>
              )}

              <div className="calc-summary">
                <div className="calc-row">
                  <span>Employee</span>
                  <span>
                    <strong>{preview.employeeName}</strong> ({preview.employeeCode})
                  </span>
                </div>
                <div className="calc-row">
                  <span>Basic Salary</span>
                  <span>{formatCurrency(preview.basicSalary)}</span>
                </div>
                <div className="calc-row">
                  <span>HRA</span>
                  <span>{formatCurrency(preview.hra)}</span>
                </div>
                <div className="calc-row">
                  <span>Other Allowance</span>
                  <span>{formatCurrency(preview.otherAllowance)}</span>
                </div>
                <div className="calc-row">
                  <span>Bonus</span>
                  <span>{formatCurrency(preview.bonus)}</span>
                </div>
                <div className="calc-row" style={{ fontWeight: 600 }}>
                  <span>Gross Salary</span>
                  <span>{formatCurrency(preview.grossSalary)}</span>
                </div>
                <div className="calc-row">
                  <span>Daily Salary ({preview.workingDays} working days)</span>
                  <span>{formatCurrency(preview.dailySalary ?? preview.grossSalary / preview.workingDays)}</span>
                </div>
                <div className="calc-row">
                  <span>Approved Unpaid Leave Days</span>
                  <span>{preview.unpaidLeaveDays} day(s)</span>
                </div>
                <div className="calc-row">
                  <span>Unpaid Leave Deduction</span>
                  <span>- {formatCurrency(preview.unpaidLeaveDeduction)}</span>
                </div>
                <div className="calc-row">
                  <span>Other Deductions</span>
                  <span>- {formatCurrency(preview.otherDeductions)}</span>
                </div>
                <div className="calc-row total">
                  <span>Final Net Salary</span>
                  <span>{formatCurrency(preview.netSalary)}</span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                disabled={generating || preview.alreadyGenerated}
                onClick={handleGeneratePayroll}
              >
                {generating ? 'Generating...' : 'Generate Payroll'}
              </button>
            </div>
          )}
        </div>

        <div className="card">
          <div className="page-header" style={{ marginBottom: '16px' }}>
            <h2 className="section-heading" style={{ marginBottom: 0 }}>
              Generated Payroll History
            </h2>
            {payrolls.length > 0 && (
              <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                Page Gross: <strong>{formatCurrency(pageSummary.totalGross)}</strong> · Page Net:{' '}
                <strong>{formatCurrency(pageSummary.totalNet)}</strong>
              </div>
            )}
          </div>

          <div className="filter-bar">
            <div className="form-group" style={{ marginBottom: 0, flex: '1 1 180px' }}>
              <label className="form-label" htmlFor="history-search">
                Search Employee
              </label>
              <input
                id="history-search"
                type="text"
                className="form-control"
                placeholder="Name, dept, or EMP ID"
                value={historySearch}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0, minWidth: '160px' }}>
              <label className="form-label" htmlFor="history-month">
                Filter by Month
              </label>
              <select
                id="history-month"
                className="form-control"
                value={filterMonth}
                onChange={(e) => {
                  setFilterMonth(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Months</option>
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0, minWidth: '120px' }}>
              <label className="form-label" htmlFor="history-year">
                Filter by Year
              </label>
              <input
                id="history-year"
                type="number"
                className="form-control"
                placeholder="e.g. 2026"
                value={filterYear}
                onChange={(e) => {
                  setFilterYear(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            {(filterMonth || filterYear || historySearch) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setFilterMonth('');
                  setFilterYear('');
                  setHistorySearch('');
                  setPage(1);
                }}
              >
                Clear Filters
              </button>
            )}
          </div>

          {payrolls.length === 0 ? (
            <div className="empty-state">No payroll records found.</div>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Period</th>
                      <th>Gross Salary</th>
                      <th>Unpaid Days</th>
                      <th>Net Salary</th>
                      <th>Payslip</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrolls.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <div>
                            <strong>{item.employeeName}</strong>
                          </div>
                          <div style={{ fontSize: '12px', color: '#777777' }}>
                            {item.employeeId?.employeeId || ''}
                          </div>
                        </td>
                        <td>{item.employeeDepartment}</td>
                        <td>{formatMonthYear(item.month, item.year)}</td>
                        <td>{formatCurrency(item.grossSalary)}</td>
                        <td>{item.unpaidLeaveDays}</td>
                        <td>
                          <strong>{formatCurrency(item.netSalary)}</strong>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedPayslip(item)}
                          >
                            View Payslip
                          </button>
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
                itemLabel="payroll record"
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </div>

      <PayslipModal payslip={selectedPayslip} onClose={() => setSelectedPayslip(null)} />
    </div>
  );
}
