const express = require('express');
const { body } = require('express-validator');
const {
  previewPayroll,
  generatePayroll,
  getAllPayrolls,
  getMyPayrolls,
  getPayrollById,
} = require('../controllers/payrollController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

const payrollValidation = [
  body('employeeId').notEmpty().withMessage('Please select an employee.'),
  body('month')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12.'),
  body('year')
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Please enter a valid year.'),
  body('workingDays')
    .isInt({ min: 1, max: 31 })
    .withMessage('Working days must be between 1 and 31.'),
  body('bonus')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Bonus must be 0 or greater.'),
  body('otherDeductions')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Other deductions must be 0 or greater.'),
];

// Admin payroll preview & generation
router.post('/preview', protect, adminOnly, payrollValidation, previewPayroll);
router.post('/generate', protect, adminOnly, payrollValidation, generatePayroll);

// Important: /my must be registered before /:id
router.get('/my', protect, getMyPayrolls);
router.get('/', protect, adminOnly, getAllPayrolls);
router.get('/:id', protect, getPayrollById);

module.exports = router;
