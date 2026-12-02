const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { clearEmployeeCache } = require('../config/cache');
const { generateEmployeeId } = require('../utils/idGenerator');
const { disconnectUserSockets } = require('../config/socket');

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

function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function sendTokenCookie(res, user) {
  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.cookie('token', token, getCookieOptions());
}

// POST /api/auth/register - Public Employee registration (pending Admin activation)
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
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const employeeId = await generateEmployeeId();

    // Force employee role, zero salary defaults, and isActive: false until Admin activates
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
      isActive: false,
    });

    clearEmployeeCache();

    res.status(201).json({
      message: 'Registration submitted. Your account is pending Admin activation before you can sign in.',
      pendingApproval: true,
      user: formatSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/login - Login for Admin and active Employees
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
        message: 'Your account is inactive or pending Admin activation. Please contact Admin.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    sendTokenCookie(res, user);

    res.json({
      message: 'Login successful.',
      user: formatSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/logout - Clear authentication cookie and close active sockets
function logoutUser(req, res) {
  const token = req.cookies?.token;
  if (token && process.env.JWT_SECRET) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded?.id) {
        disconnectUserSockets(decoded.id);
      }
    } catch (error) {
      // Ignore expired/invalid tokens on logout
    }
  }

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
