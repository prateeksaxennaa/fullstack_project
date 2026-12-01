const express = require('express');
const { query } = require('express-validator');
const {
  checkIn,
  checkOut,
  getMyAttendance,
  getMyTodayAttendance,
  getAllAttendance,
} = require('../controllers/attendanceController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Employee attendance routes (always derived from req.user)
router.post('/check-in', protect, checkIn);
router.post('/check-out', protect, checkOut);
router.get('/my', protect, getMyAttendance);
router.get('/my/today', protect, getMyTodayAttendance);

// Admin attendance overview route
router.get(
  '/',
  protect,
  adminOnly,
  [
    query('date')
      .optional({ values: 'falsy' })
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Date filter must be in YYYY-MM-DD format.'),
  ],
  getAllAttendance
);

module.exports = router;
