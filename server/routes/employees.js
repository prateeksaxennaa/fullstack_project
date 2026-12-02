const express = require('express');
const { body } = require('express-validator');
const {
  getEmployees,
  getEmployeeOptions,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
  activateEmployee,
} = require('../controllers/employeeController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

const employeeBaseValidation = [
  body('name').trim().notEmpty().withMessage('Full name is required.'),
  body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
  body('department').trim().notEmpty().withMessage('Department is required.'),
  body('designation').trim().notEmpty().withMessage('Designation is required.'),
  body('joiningDate')
    .notEmpty()
    .withMessage('Joining date is required.')
    .isISO8601()
    .withMessage('Please enter a valid joining date.'),
  body('basicSalary')
    .isFloat({ min: 0 })
    .withMessage('Basic salary must be a valid non-negative number.'),
  body('hra')
    .isFloat({ min: 0 })
    .withMessage('HRA must be a valid non-negative number.'),
  body('otherAllowance')
    .isFloat({ min: 0 })
    .withMessage('Other allowance must be a valid non-negative number.'),
];

// All employee management routes require Admin role
router.use(protect, adminOnly);

// Important: /options must be registered before /:id
router.get('/options', getEmployeeOptions);
router.get('/', getEmployees);
router.get('/:id', getEmployeeById);
router.post(
  '/',
  [
    ...employeeBaseValidation,
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
  ],
  createEmployee
);
router.put('/:id/activate', activateEmployee);
router.put('/:id', employeeBaseValidation, updateEmployee);
router.delete('/:id', deactivateEmployee);

module.exports = router;
