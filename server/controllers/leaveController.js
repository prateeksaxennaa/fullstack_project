const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Leave = require('../models/Leave');
const { DEMO_LEAVE_ALLOWANCE, ALLOWED_LEAVE_TYPES } = require('../config/leavePolicy');

function getKolkataDateString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function isValidDateString(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === m &&
    dt.getUTCDate() === d
  );
}

// Count calendar days inclusively using UTC midnight to prevent timezone shifts
function calculateInclusiveDays(startDateStr, endDateStr) {
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.floor((endUtc - startUtc) / (1000 * 60 * 60 * 24)) + 1;
}

// Compute used and remaining days per leave type from approved requests in targetYear
async function calculateEmployeeLeaveBalances(employeeId, targetYear) {
  const yearStart = `${targetYear}-01-01`;
  const yearEnd = `${targetYear}-12-31`;

  const approvedLeaves = await Leave.find({
    employeeId,
    status: 'approved',
    startDate: { $lte: yearEnd },
    endDate: { $gte: yearStart },
  });

  const usedByType = {
    'Casual Leave': 0,
    'Sick Leave': 0,
    'Paid Leave': 0,
    'Unpaid Leave': 0,
  };

  for (const leave of approvedLeaves) {
    const effectiveStart = leave.startDate < yearStart ? yearStart : leave.startDate;
    const effectiveEnd = leave.endDate > yearEnd ? yearEnd : leave.endDate;
    const daysInYear = calculateInclusiveDays(effectiveStart, effectiveEnd);
    usedByType[leave.leaveType] = (usedByType[leave.leaveType] || 0) + daysInYear;
  }

  const balances = {};
  for (const type of ALLOWED_LEAVE_TYPES) {
    const allowance = DEMO_LEAVE_ALLOWANCE[type];
    const used = usedByType[type] || 0;
    balances[type] = {
      allowance,
      used,
      remaining: allowance === null ? null : Math.max(0, allowance - used),
    };
  }

  return balances;
}

// POST /api/leaves - Employee submits a new leave request
async function applyLeave(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { leaveType, startDate, endDate, reason } = req.body;

    if (!isValidDateString(startDate) || !isValidDateString(endDate)) {
      return res.status(400).json({ message: 'Please provide valid start and end dates.' });
    }

    const today = getKolkataDateString();
    if (startDate < today) {
      return res.status(400).json({ message: 'Start date cannot be in the past.' });
    }

    if (endDate < startDate) {
      return res.status(400).json({ message: 'End date cannot be earlier than start date.' });
    }

    const days = calculateInclusiveDays(startDate, endDate);

    // Prevent overlapping pending or approved leave applications
    const overlapping = await Leave.findOne({
      employeeId: req.user._id,
      status: { $in: ['pending', 'approved'] },
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    });

    if (overlapping) {
      return res.status(400).json({
        message: 'You already have a pending or approved leave request overlapping these dates.',
      });
    }

    // Check remaining balance for limited leave categories
    const targetYear = Number(startDate.slice(0, 4));
    const balances = await calculateEmployeeLeaveBalances(req.user._id, targetYear);
    const typeBalance = balances[leaveType];

    if (typeBalance.allowance !== null && days > typeBalance.remaining) {
      return res.status(400).json({
        message: `Insufficient ${leaveType} balance. Remaining: ${typeBalance.remaining} day(s).`,
      });
    }

    const leave = await Leave.create({
      employeeId: req.user._id,
      leaveType,
      startDate,
      endDate,
      days,
      reason: reason.trim(),
      status: 'pending',
    });

    res.status(201).json(leave);
  } catch (error) {
    next(error);
  }
}

// GET /api/leaves/my - Employee views own leave history
async function getMyLeaves(req, res, next) {
  try {
    const leaves = await Leave.find({ employeeId: req.user._id }).sort({ createdAt: -1 });
    res.json(leaves);
  } catch (error) {
    next(error);
  }
}

// GET /api/leaves/my/balance - Employee views current year's remaining leave balances
async function getMyLeaveBalance(req, res, next) {
  try {
    const currentYear = Number(getKolkataDateString().slice(0, 4));
    const balances = await calculateEmployeeLeaveBalances(req.user._id, currentYear);
    res.json({
      year: currentYear,
      isDemoPolicy: true,
      balances,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/leaves - Admin views all leave requests with status filter and pagination
async function getAllLeaves(req, res, next) {
  try {
    const statusQuery = (req.query.status || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const filter = {};
    if (['pending', 'approved', 'rejected'].includes(statusQuery)) {
      filter.status = statusQuery;
    }

    const total = await Leave.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const leaves = await Leave.find(filter)
      .populate('employeeId', 'name employeeId department designation')
      .populate('reviewedBy', 'name employeeId')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit);

    res.json({
      leaves,
      total,
      page: safePage,
      limit,
      totalPages,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/leaves/:id/status - Admin approves or rejects a pending leave request
async function updateLeaveStatus(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid leave request ID.' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const requestedStatus = req.body.status.toLowerCase();

    const leave = await Leave.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found.' });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({
        message: 'Only pending leave requests can be reviewed.',
      });
    }

    if (requestedStatus === 'approved') {
      const targetYear = Number(leave.startDate.slice(0, 4));
      const balances = await calculateEmployeeLeaveBalances(leave.employeeId, targetYear);
      const typeBalance = balances[leave.leaveType];

      if (typeBalance.allowance !== null && leave.days > typeBalance.remaining) {
        return res.status(400).json({
          message: `Cannot approve request. Insufficient ${leave.leaveType} balance (remaining: ${typeBalance.remaining} day(s)).`,
        });
      }
    }

    leave.status = requestedStatus;
    leave.reviewedBy = req.user._id;
    leave.reviewedAt = new Date();
    await leave.save();

    const updatedLeave = await Leave.findById(leave._id)
      .populate('employeeId', 'name employeeId department designation')
      .populate('reviewedBy', 'name employeeId');

    res.json(updatedLeave);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  applyLeave,
  getMyLeaves,
  getMyLeaveBalance,
  getAllLeaves,
  updateLeaveStatus,
};
