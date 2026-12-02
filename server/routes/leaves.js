const express = require('express');
const { body } = require('express-validator');
const {
  applyLeave,
  cancelLeave,
  getMyLeaves,
  getMyLeaveBalance,
  getAllLeaves,
  updateLeaveStatus,
} = require('../controllers/leaveController');
const { protect, adminOnly } = require('../middleware/auth');
const { ALLOWED_LEAVE_TYPES } = require('../config/leavePolicy');

const router = express.Router();

// Employee leave routes
router.post(
  '/',
  protect,
  [
    body('leaveType')
      .isIn(ALLOWED_LEAVE_TYPES)
      .withMessage('Please select a valid leave type.'),
    body('startDate').notEmpty().withMessage('Start date is required.'),
    body('endDate').notEmpty().withMessage('End date is required.'),
    body('reason').trim().notEmpty().withMessage('Reason is required.'),
  ],
  applyLeave
);
router.get('/my', protect, getMyLeaves);
router.get('/my/balance', protect, getMyLeaveBalance);
router.delete('/:id', protect, cancelLeave);

// Admin leave routes
router.get('/', protect, adminOnly, getAllLeaves);
router.put(
  '/:id/status',
  protect,
  adminOnly,
  [
    body('status')
      .isIn(['approved', 'rejected'])
      .withMessage('Status must be approved or rejected.'),
  ],
  updateLeaveStatus
);

module.exports = router;
