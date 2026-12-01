const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { clearEmployeeCache } = require('../config/cache');

// Helper to build safe user response without password hash
function formatSafeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    employeeId: user.employeeId,
    department: user.department,
    designation: user.designation,
    joiningDate: user.joiningDate,
    basicSalary: user.basicSalary,
    hra: user.hra,
    otherAllowance: user.otherAllowance,
    isActive: user.isActive,
  };
}

// Helper to get cookie options suited for local dev and production
function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
}

// Helper to sign JWT and attach HTTP-only cookie
function sendTokenCookie(res, user) {
  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.cookie('token', token, getCookieOptions());
}

// Helper to generate sequential Employee IDs like EMP001, EMP002, EMP003
async function generateEmployeeId() {
  const users = await User.find({}, 'employeeId');
  let maxNumber = 0;

  for (const user of users) {
    const match = /^EMP(\d+)$/i.exec(user.employeeId || '');
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNumber) {
        maxNumber = num;
      }
    }
  }

  return `EMP${String(maxNumber + 1).padStart(3, '0')}`;
}

// POST /api/auth/register - Public Employee registration only
async function registerUser(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const employeeId = await generateEmployeeId();

    // Always force employee role; never accept role from public registration
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'employee',
      employeeId,
      department: 'General',
      designation: 'Employee',
      joiningDate: new Date(),
      basicSalary: 0,
      hra: 0,
      otherAllowance: 0,
      isActive: true,
    });

    clearEmployeeCache();
    sendTokenCookie(res, user);

    res.status(201).json({
      message: 'Account created successfully.',
      user: formatSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/login - Login for Admin and Employee
async function loginUser(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account is deactivated. Please contact Admin.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    clearEmployeeCache();
    sendTokenCookie(res, user);

    res.json({
      message: 'Login successful.',
      user: formatSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/logout - Clear authentication cookie
function logoutUser(req, res) {
  const isProduction = process.env.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
  });
  res.json({ message: 'Logged out successfully.' });
}

// GET /api/auth/me - Return authenticated user's profile
function getCurrentUser(req, res) {
  res.json({ user: req.user });
}

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
};
