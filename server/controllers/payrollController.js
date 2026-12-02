const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Payroll = require('../models/Payroll');
const User = require('../models/User');
const Leave = require('../models/Leave');
const {
  calculateInclusiveDays,
  getDaysInMonth,
  getPaginationParams,
} = require('../utils/dateUtils');
const { escapeRegex } = require('../utils/regexUtils');
const { emitToUser } = require('../config/socket');

// Retrieve approved Unpaid Leave days falling strictly within the selected month/year
async function getApprovedUnpaidLeaveDaysForMonth(employeeId, month, year) {
  const daysInMonth = getDaysInMonth(month, year);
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

// Perform backend payroll calculation rounded consistently to 2 decimal places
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

    const parsedMonth = Number(month);
    const parsedYear = Number(year);
    const parsedWorkingDays = Number(workingDays);
    const parsedBonus = Number(Number(bonus).toFixed(2));
    const parsedOtherDeductions = Number(Number(otherDeductions).toFixed(2));

    const maxMonthDays = getDaysInMonth(parsedMonth, parsedYear);
    if (parsedWorkingDays > maxMonthDays) {
      return res.status(400).json({
        message: `Working days cannot exceed ${maxMonthDays} for the selected month.`,
      });
    }

    const employee = await User.findOne({ _id: employeeId, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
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
      dailySalary: Number((calc.grossSalary / parsedWorkingDays).toFixed(2)),
      alreadyGenerated: Boolean(existingPayroll),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/payroll/generate - Recalculate on backend and save immutable payroll snapshot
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

    const parsedMonth = Number(month);
    const parsedYear = Number(year);
    const parsedWorkingDays = Number(workingDays);
    const parsedBonus = Number(Number(bonus).toFixed(2));
    const parsedOtherDeductions = Number(Number(otherDeductions).toFixed(2));

    const maxMonthDays = getDaysInMonth(parsedMonth, parsedYear);
    if (parsedWorkingDays > maxMonthDays) {
      return res.status(400).json({
        message: `Working days cannot exceed ${maxMonthDays} for the selected month.`,
      });
    }

    const employee = await User.findOne({ _id: employeeId, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    if (!employee.isActive) {
      return res.status(400).json({
        message: 'Cannot generate payroll for an inactive employee.',
      });
    }

    const existingPayroll = await Payroll.findOne({
      employeeId: employee._id,
      month: parsedMonth,
      year: parsedYear,
    });

    if (existingPayroll) {
      return res.status(409).json({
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

    // Emit minimal non-sensitive metadata to the employee's private room
    emitToUser(employee._id, 'payroll:generated', {
      payrollId: populated._id,
      month: parsedMonth,
      year: parsedYear,
    });

    res.status(201).json(populated);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Payroll has already been generated for this employee for the selected month.',
      });
    }
    next(error);
  }
}

// GET /api/payroll - Admin views all payroll records with optional month/year/search filters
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

    const search = (req.query.search || '').trim();
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const matchingUsers = await User.find({ employeeId: regex }, '_id');
      filter.$or = [
        { employeeName: regex },
        { employeeDepartment: regex },
        { employeeId: { $in: matchingUsers.map((u) => u._id) } },
      ];
    }

    const { page, limit } = getPaginationParams(req.query, 10, 100);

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
