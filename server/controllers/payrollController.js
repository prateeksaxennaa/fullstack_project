const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Payroll = require('../models/Payroll');
const User = require('../models/User');
const Leave = require('../models/Leave');

// Count inclusive calendar days between two YYYY-MM-DD strings
function calculateInclusiveDays(startDateStr, endDateStr) {
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.floor((endUtc - startUtc) / (1000 * 60 * 60 * 24)) + 1;
}

// Retrieve approved Unpaid Leave days falling strictly within the selected month/year
async function getApprovedUnpaidLeaveDaysForMonth(employeeId, month, year) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;
  const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(
    2,
    '0'
  )}`;

  const approvedUnpaidLeaves = await Leave.find({
    employeeId,
    leaveType: 'Unpaid Leave',
    status: 'approved',
    startDate: { $lte: monthEnd },
    endDate: { $gte: monthStart },
  });

  let unpaidLeaveDays = 0;
  for (const leave of approvedUnpaidLeaves) {
    const effectiveStart = leave.startDate < monthStart ? monthStart : leave.startDate;
    const effectiveEnd = leave.endDate > monthEnd ? monthEnd : leave.endDate;
    unpaidLeaveDays += calculateInclusiveDays(effectiveStart, effectiveEnd);
  }

  return unpaidLeaveDays;
}

// Perform educational payroll calculation on the backend
async function buildPayrollCalculation({
  employee,
  month,
  year,
  workingDays,
  bonus,
  otherDeductions,
}) {
  const unpaidLeaveDays = await getApprovedUnpaidLeaveDaysForMonth(
    employee._id,
    month,
    year
  );

  const basicSalary = Number(employee.basicSalary || 0);
  const hra = Number(employee.hra || 0);
  const otherAllowance = Number(employee.otherAllowance || 0);

  const grossSalary = Number((basicSalary + hra + otherAllowance + bonus).toFixed(2));
  const dailySalary = grossSalary / workingDays;
  const unpaidLeaveDeduction = Number((dailySalary * unpaidLeaveDays).toFixed(2));
  const netSalary = Number(
    (grossSalary - unpaidLeaveDeduction - otherDeductions).toFixed(2)
  );

  return {
    basicSalary,
    hra,
    otherAllowance,
    bonus,
    workingDays,
    unpaidLeaveDays,
    unpaidLeaveDeduction,
    otherDeductions,
    grossSalary,
    netSalary,
  };
}

// POST /api/payroll/preview - Calculate payroll without saving
async function previewPayroll(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const {
      employeeId,
      month,
      year,
      workingDays,
      bonus = 0,
      otherDeductions = 0,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ message: 'Please select a valid employee.' });
    }

    const employee = await User.findOne({ _id: employeeId, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    const parsedMonth = Number(month);
    const parsedYear = Number(year);
    const parsedWorkingDays = Number(workingDays);
    const parsedBonus = Number(bonus);
    const parsedOtherDeductions = Number(otherDeductions);

    const calc = await buildPayrollCalculation({
      employee,
      month: parsedMonth,
      year: parsedYear,
      workingDays: parsedWorkingDays,
      bonus: parsedBonus,
      otherDeductions: parsedOtherDeductions,
    });

    if (calc.netSalary < 0) {
      return res.status(400).json({
        message: 'Net salary cannot be negative. Please reduce deductions.',
      });
    }

    const existingPayroll = await Payroll.findOne({
      employeeId: employee._id,
      month: parsedMonth,
      year: parsedYear,
    });

    res.json({
      employeeId: employee._id,
      employeeCode: employee.employeeId,
      employeeName: employee.name,
      employeeDepartment: employee.department,
      employeeDesignation: employee.designation,
      month: parsedMonth,
      year: parsedYear,
      ...calc,
      alreadyGenerated: Boolean(existingPayroll),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/payroll/generate - Recalculate on backend and save payroll snapshot
async function generatePayroll(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const {
      employeeId,
      month,
      year,
      workingDays,
      bonus = 0,
      otherDeductions = 0,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ message: 'Please select a valid employee.' });
    }

    const employee = await User.findOne({ _id: employeeId, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    const parsedMonth = Number(month);
    const parsedYear = Number(year);
    const parsedWorkingDays = Number(workingDays);
    const parsedBonus = Number(bonus);
    const parsedOtherDeductions = Number(otherDeductions);

    const existingPayroll = await Payroll.findOne({
      employeeId: employee._id,
      month: parsedMonth,
      year: parsedYear,
    });

    if (existingPayroll) {
      return res.status(400).json({
        message: 'Payroll has already been generated for this employee for the selected month.',
      });
    }

    const calc = await buildPayrollCalculation({
      employee,
      month: parsedMonth,
      year: parsedYear,
      workingDays: parsedWorkingDays,
      bonus: parsedBonus,
      otherDeductions: parsedOtherDeductions,
    });

    if (calc.netSalary < 0) {
      return res.status(400).json({
        message: 'Net salary cannot be negative. Please reduce deductions.',
      });
    }

    const payroll = await Payroll.create({
      employeeId: employee._id,
      employeeName: employee.name,
      employeeDepartment: employee.department,
      employeeDesignation: employee.designation,
      month: parsedMonth,
      year: parsedYear,
      ...calc,
      createdBy: req.user._id,
    });

    const populated = await Payroll.findById(payroll._id).populate(
      'employeeId',
      'employeeId'
    );
    res.status(201).json(populated);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: 'Payroll has already been generated for this employee for the selected month.',
      });
    }
    next(error);
  }
}

// GET /api/payroll - Admin views all payroll records with optional month/year filters and pagination
async function getAllPayrolls(req, res, next) {
  try {
    const filter = {};
    if (req.query.month) {
      const m = parseInt(req.query.month, 10);
      if (m >= 1 && m <= 12) filter.month = m;
    }
    if (req.query.year) {
      const y = parseInt(req.query.year, 10);
      if (y >= 2000 && y <= 2100) filter.year = y;
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const total = await Payroll.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const payrolls = await Payroll.find(filter)
      .populate('employeeId', 'employeeId')
      .sort({ year: -1, month: -1, createdAt: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit);

    res.json({
      payrolls,
      total,
      page: safePage,
      limit,
      totalPages,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/payroll/my - Authenticated employee's own payslips only
async function getMyPayrolls(req, res, next) {
  try {
    const payrolls = await Payroll.find({ employeeId: req.user._id })
      .populate('employeeId', 'employeeId')
      .sort({ year: -1, month: -1, createdAt: -1 });
    res.json(payrolls);
  } catch (error) {
    next(error);
  }
}

// GET /api/payroll/:id - Admin can view any payslip; Employee can view only their own
async function getPayrollById(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid payroll ID.' });
    }

    const payroll = await Payroll.findById(req.params.id).populate(
      'employeeId',
      'employeeId name'
    );

    if (!payroll) {
      return res.status(404).json({ message: 'Payslip record not found.' });
    }

    const ownerId =
      typeof payroll.employeeId === 'object' && payroll.employeeId !== null
        ? payroll.employeeId._id.toString()
        : String(payroll.employeeId);

    if (req.user.role !== 'admin' && ownerId !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Access denied. You can only view your own payslips.',
      });
    }

    res.json(payroll);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  previewPayroll,
  generatePayroll,
  getAllPayrolls,
  getMyPayrolls,
  getPayrollById,
};
