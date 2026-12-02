const { validationResult } = require('express-validator');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { getKolkataDateString, getPaginationParams } = require('../utils/dateUtils');
const { escapeRegex } = require('../utils/regexUtils');

function formatWorkingHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) {
    return 'In Progress';
  }
  const diffMs = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  const totalMinutes = Math.max(0, Math.floor(diffMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

function formatAttendanceRecord(record) {
  if (!record) return null;
  const obj = record.toObject ? record.toObject() : { ...record };
  return {
    ...obj,
    workingHours: formatWorkingHours(obj.checkIn, obj.checkOut),
  };
}

// POST /api/attendance/check-in - Authenticated user checks in once per Kolkata day
async function checkIn(req, res, next) {
  try {
    const today = getKolkataDateString();
    const existing = await Attendance.findOne({
      employeeId: req.user._id,
      date: today,
    });

    if (existing) {
      if (existing.checkOut) {
        return res.status(409).json({
          message: 'You have already completed attendance for today.',
        });
      }
      return res.status(409).json({
        message: 'You have already checked in today.',
      });
    }

    const record = await Attendance.create({
      employeeId: req.user._id,
      date: today,
      checkIn: new Date(),
    });

    res.status(201).json(formatAttendanceRecord(record));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You have already checked in today.' });
    }
    next(error);
  }
}

// POST /api/attendance/check-out - Atomic check-out once after checking in
async function checkOut(req, res, next) {
  try {
    const today = getKolkataDateString();

    const updatedRecord = await Attendance.findOneAndUpdate(
      {
        employeeId: req.user._id,
        date: today,
        checkOut: null,
      },
      { $set: { checkOut: new Date() } },
      { new: true }
    );

    if (!updatedRecord) {
      const existing = await Attendance.findOne({
        employeeId: req.user._id,
        date: today,
      });

      if (!existing) {
        return res.status(400).json({
          message: 'You must check in before checking out.',
        });
      }

      return res.status(409).json({
        message: 'You have already checked out today.',
      });
    }

    res.json(formatAttendanceRecord(updatedRecord));
  } catch (error) {
    next(error);
  }
}

// GET /api/attendance/my - Authenticated user's own attendance history
async function getMyAttendance(req, res, next) {
  try {
    const records = await Attendance.find({ employeeId: req.user._id }).sort({
      date: -1,
      checkIn: -1,
    });

    res.json(records.map(formatAttendanceRecord));
  } catch (error) {
    next(error);
  }
}

// GET /api/attendance/my/today - Authenticated user's attendance record for today
async function getMyTodayAttendance(req, res, next) {
  try {
    const today = getKolkataDateString();
    const record = await Attendance.findOne({
      employeeId: req.user._id,
      date: today,
    });

    res.json({
      date: today,
      record: formatAttendanceRecord(record),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/attendance - Admin views all attendance with date filter, search, and pagination
async function getAllAttendance(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { date = '', search = '' } = req.query;
    const { page, limit } = getPaginationParams(req.query, 10, 100);

    const filter = {};

    if (date.trim()) {
      filter.date = date.trim();
    }

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingUsers = await User.find(
        { $or: [{ name: regex }, { employeeId: regex }] },
        '_id'
      );
      filter.employeeId = { $in: matchingUsers.map((u) => u._id) };
    }

    const total = await Attendance.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const records = await Attendance.find(filter)
      .populate('employeeId', 'name employeeId department designation')
      .sort({ date: -1, checkIn: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit);

    res.json({
      records: records.map(formatAttendanceRecord),
      total,
      page: safePage,
      limit,
      totalPages,
      todayDate: getKolkataDateString(),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  checkIn,
  checkOut,
  getMyAttendance,
  getMyTodayAttendance,
  getAllAttendance,
};
