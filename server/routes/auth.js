const express = require('express');
const { body } = require('express-validator');
const {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter');
const { issueCsrfToken } = require('../middleware/csrf');

const router = express.Router();

// GET /api/auth/csrf-token
router.get('/csrf-token', issueCsrfToken);

// POST /api/auth/register
router.post(
  '/register',
  registerLimiter,
  [
    body('name').trim().notEmpty().withMessage('Full name is required.'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
  ],
  registerUser
);

// POST /api/auth/login
router.post(
  '/login',
  loginLimiter,
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  loginUser
);

// POST /api/auth/logout
router.post('/logout', logoutUser);

// GET /api/auth/me
router.get('/me', protect, getCurrentUser);

module.exports = router;
