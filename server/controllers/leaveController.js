const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Leave = require('../models/Leave');
const User = require('../models/User');
const { DEMO_LEAVE_ALLOWANCE, ALLOWED_LEAVE_TYPES } = require('../config/leavePolicy');
const {
  getKolkataDateString,
  isValidDateString,
  calculateInclusiveDays,
  splitDateRangeByYear,
  getPaginationParams,
} = require('../utils/dateUtils');
const { escapeRegex } = require('../utils/regexUtils');
const { emitToUser, emitToAdmins } = require('../config/socket');

// Compute approved (used), pending (reserved), and remaining days per leave type in targetYear
async function calculateEmployeeLeaveBalances(employeeId, targetYear) {
  const yearStart = `${targetYear}-01-01`;
  const yearEnd = `${targetYear}-12-31`;

  const activeLeaves = await Leave.find({
    employeeId,
    status: { $in: ['approved', 'pending'] },
    startDate: { $lte: yearEnd },
    endDate: { $gte: yearStart },
  });

  const usedByType = {};
  const pendingByType = {};

  for (const type of ALLOWED_LEAVE_TYPES) {
    usedByType[type] = 0;
    pendingByType[type] = 0;
  }

  for (const leave of activeLeaves) {
    const effectiveStart = leave.startDate < yearStart ? yearStart : leave.startDate;
    const effectiveEnd = leave.endDate > yearEnd ? yearEnd : leave.endDate;
    const daysInYear = calculateInclusiveDays(effectiveStart, effectiveEnd);

    if (leave.status === 'approved') {
      usedByType[leave.leaveType] = (usedByType[leave.leaveType] || 0) + daysInYear;
    } else if (leave.status === 'pending') {
      pendingByType[leave.leaveType] = (pendingByType[leave.leaveType] || 0) + daysInYear;
    }
  }

  const balances = {};
  for (const type of ALLOWED_LEAVE_TYPES) {
    const allowance = DEMO_LEAVE_ALLOWANCE[type];
    const used = usedByType[type] || 0;
    const pending = pendingByType[type] || 0;
    balances[type] = {
      allowance,
      used,
      pending,
      remaining: allowance === null ? null : Math.max(0, allowance - used - pending),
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
      return res.status(409).json({
        message: 'You already have a pending or approved leave request overlapping these dates.',
      });
    }

    // Validate balance for each calendar year covered by the date range
    const daysByYear = splitDateRangeByYear(startDate, endDate);
    for (const [yearKey, yearDays] of Object.entries(daysByYear)) {
      const balances = await calculateEmployeeLeaveBalances(req.user._id, Number(yearKey));
      const typeBalance = balances[leaveType];

      if (typeBalance.allowance !== null && yearDays > typeBalance.remaining) {
        return res.status(400).json({
          message: `Insufficient ${leaveType} balance for ${yearKey}. Available (after approved & pending): ${typeBalance.remaining} day(s).`,
        });
      }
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

    emitToAdmins('leave:created', {
      leaveId: leave._id,
      employeeName: req.user.name,
      leaveType: leave.leaveType,
      days: leave.days,
      startDate: leave.startDate,
      endDate: leave.endDate,
    });

    res.status(201).json(leave);
  } catch (error) {
    next(error);
  }
}

// DELETE /api/leaves/:id - Employee cancels their own pending leave request
async function cancelLeave(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid leave request ID.' });
    }

    const leave = await Leave.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found.' });
    }

    if (leave.employeeId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only cancel your own leave requests.' });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending leave requests can be cancelled.' });
    }

    leave.status = 'cancelled';
    await leave.save();

    res.json({
      message: 'Leave request cancelled successfully.',
      leave,
    });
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

// GET /api/leaves - Admin views all leave requests with status filter, search, and pagination
async function getAllLeaves(req, res, next) {
  try {
    const statusQuery = (req.query.status || '').trim().toLowerCase();
    const search = (req.query.search || '').trim();
    const { page, limit } = getPaginationParams(req.query, 10, 100);

    const filter = {};
    if (['pending', 'approved', 'rejected', 'cancelled'].includes(statusQuery)) {
      filter.status = statusQuery;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const matchingUsers = await User.find(
        { $or: [{ name: regex }, { employeeId: regex }] },
        '_id'
      );
      filter.employeeId = { $in: matchingUsers.map((u) => u._id) };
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

// PUT /api/leaves/:id/status - Admin approves or rejects a pending leave request atomically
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

    const existingLeave = await Leave.findById(req.params.id);
    if (!existingLeave) {
      return res.status(404).json({ message: 'Leave request not found.' });
    }

    if (existingLeave.status !== 'pending') {
      return res.status(409).json({
        message: 'Only pending leave requests can be reviewed.',
      });
    }

    // Atomically transition pending -> requestedStatus to prevent concurrent double-review
    const claimedLeave = await Leave.findOneAndUpdate(
      { _id: req.params.id, status: 'pending' },
      {
        $set: {
          status: requestedStatus,
          reviewedBy: req.user._id,
          reviewedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!claimedLeave) {
      return res.status(409).json({
        message: 'This leave request was already reviewed.',
      });
    }

    // Post-claim balance verification across covered years prevents concurrent over-approval
    if (requestedStatus === 'approved') {
      const daysByYear = splitDateRangeByYear(claimedLeave.startDate, claimedLeave.endDate);
      for (const yearKey of Object.keys(daysByYear)) {
        const yearNum = Number(yearKey);
        const yearStart = `${yearNum}-01-01`;
        const yearEnd = `${yearNum}-12-31`;
        const allowance = DEMO_LEAVE_ALLOWANCE[claimedLeave.leaveType];

        if (allowance !== null) {
          const approvedInYear = await Leave.find({
            employeeId: claimedLeave.employeeId,
            leaveType: claimedLeave.leaveType,
            status: 'approved',
            startDate: { $lte: yearEnd },
            endDate: { $gte: yearStart },
          });

          let totalApprovedDays = 0;
          for (const item of approvedInYear) {
            const effStart = item.startDate < yearStart ? yearStart : item.startDate;
            const effEnd = item.endDate > yearEnd ? yearEnd : item.endDate;
            totalApprovedDays += calculateInclusiveDays(effStart, effEnd);
          }

          if (totalApprovedDays > allowance) {
            // Roll back atomic claim so the request returns cleanly to pending
            await Leave.findByIdAndUpdate(claimedLeave._id, {
              $set: { status: 'pending', reviewedBy: null, reviewedAt: null },
            });
            return res.status(400).json({
              message: `Cannot approve request. Total approved ${claimedLeave.leaveType} days in ${yearNum} would exceed annual allowance (${allowance} day(s)).`,
            });
          }
        }
      }
    }

    const updatedLeave = await Leave.findById(claimedLeave._id)
      .populate('employeeId', 'name employeeId department designation')
      .populate('reviewedBy', 'name employeeId');

    emitToUser(claimedLeave.employeeId, 'leave:updated', {
      leaveId: updatedLeave._id,
      leaveType: updatedLeave.leaveType,
      status: updatedLeave.status,
      startDate: updatedLeave.startDate,
      endDate: updatedLeave.endDate,
    });

    res.json(updatedLeave);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  applyLeave,
  cancelLeave,
  getMyLeaves,
  getMyLeaveBalance,
  getAllLeaves,
  updateLeaveStatus,
};
