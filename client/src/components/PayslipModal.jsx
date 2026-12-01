const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatMonthYear(month, year) {
  const monthName = MONTH_NAMES[month - 1] || `Month ${month}`;
  return `${monthName} ${year}`;
}

export function formatCurrency(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PayslipModal({ payslip, onClose }) {
  if (!payslip) return null;

  const employeeCode =
    typeof payslip.employeeId === 'object' && payslip.employeeId !== null
      ? payslip.employeeId.employeeId
      : payslip.employeeId;

  const salaryPeriod = formatMonthYear(payslip.month, payslip.year);

  function handlePrint() {
    window.print();
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-card-wide">
        <div className="modal-header no-print">
          <h3 className="modal-title">Monthly Payslip</h3>
          <div className="table-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={handlePrint}>
              Print / Save as PDF
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="payslip-doc printable-payslip">
          <div className="payslip-header">
            <div>
              <div className="payslip-company">TechNova</div>
              <div style={{ color: '#777777', fontSize: '13px', marginTop: '4px' }}>
                Salary Payslip for {salaryPeriod}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '13px', color: '#777777' }}>
              <div>Employee ID: <strong style={{ color: '#242424' }}>{employeeCode}</strong></div>
              <div>Working Days: {payslip.workingDays}</div>
            </div>
          </div>

          <div className="payslip-meta">
            <div>
              <span style={{ color: '#777777' }}>Employee Name: </span>
              <strong>{payslip.employeeName}</strong>
            </div>
            <div>
              <span style={{ color: '#777777' }}>Salary Month: </span>
              <strong>{salaryPeriod}</strong>
            </div>
            <div>
              <span style={{ color: '#777777' }}>Department: </span>
              <strong>{payslip.employeeDepartment}</strong>
            </div>
            <div>
              <span style={{ color: '#777777' }}>Designation: </span>
              <strong>{payslip.employeeDesignation}</strong>
            </div>
          </div>

          <table className="payslip-table">
            <thead>
              <tr>
                <th>Earnings</th>
                <th>Amount</th>
                <th>Deductions</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Basic Salary</td>
                <td>{formatCurrency(payslip.basicSalary)}</td>
                <td>
                  Unpaid Leave ({payslip.unpaidLeaveDays} day
                  {payslip.unpaidLeaveDays === 1 ? '' : 's'})
                </td>
                <td>{formatCurrency(payslip.unpaidLeaveDeduction)}</td>
              </tr>
              <tr>
                <td>HRA</td>
                <td>{formatCurrency(payslip.hra)}</td>
                <td>Other Deductions</td>
                <td>{formatCurrency(payslip.otherDeductions)}</td>
              </tr>
              <tr>
                <td>Other Allowance</td>
                <td>{formatCurrency(payslip.otherAllowance)}</td>
                <td></td>
                <td></td>
              </tr>
              <tr>
                <td>Bonus</td>
                <td>{formatCurrency(payslip.bonus)}</td>
                <td></td>
                <td></td>
              </tr>
              <tr>
                <th>Gross Salary</th>
                <th>{formatCurrency(payslip.grossSalary)}</th>
                <th>Total Deductions</th>
                <th>
                  {formatCurrency(
                    Number(payslip.unpaidLeaveDeduction || 0) + Number(payslip.otherDeductions || 0)
                  )}
                </th>
              </tr>
            </tbody>
          </table>

          <div className="payslip-net-box">
            <span>Net Salary Payable</span>
            <span>{formatCurrency(payslip.netSalary)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
