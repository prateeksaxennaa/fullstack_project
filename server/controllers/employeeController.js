const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { employeeCache, clearEmployeeCache } = require('../config/cache');

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatSafeEmployee(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
}

// Generate sequential Employee IDs like EMP001, EMP002, EMP003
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

// GET /api/employees - List active employees with search, department filter, and pagination
async function getEmployees(req, res, next) {
  try {
    const { search = '', department = '' } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 5));

    const cacheKey = `employees:${search.trim().toLowerCase()}:${
      department.trim() || 'All'
    }:${page}:${limit}`;
    const cachedData = employeeCache.get(cacheKey);

    if (cachedData) {
      res.set('X-Cache', 'HIT');
      return res.json(cachedData);
    }

    const filter = { role: 'employee', isActive: true };

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { employeeId: regex }];
    }

    if (department.trim() && department !== 'All') {
      filter.department = department.trim();
    }

    const total = await User.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const employees = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit);

    const departments = await User.distinct('department', {
      role: 'employee',
      isActive: true,
    });

    const responsePayload = {
      employees,
      total,
      page: safePage,
      limit,
      totalPages,
      departments: departments.filter(Boolean).sort(),
    };

    employeeCache.set(cacheKey, responsePayload);
    res.set('X-Cache', 'MISS');
    res.json(responsePayload);
  } catch (error) {
    next(error);
  }
}

// GET /api/employees/:id - Get single employee details
async function getEmployeeById(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const employee = await User.findOne({ _id: req.params.id, role: 'employee' }).select(
      '-password'
    );

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    res.json(employee);
  } catch (error) {
    next(error);
  }
}

// POST /api/employees - Create a new employee account
async function createEmployee(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const {
      name,
      email,
      password,
      department,
      designation,
      joiningDate,
      basicSalary,
      hra,
      otherAllowance,
    } = req.body;

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const employeeId = await generateEmployeeId();

    const newEmployee = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'employee',
      employeeId,
      department: department.trim(),
      designation: designation.trim(),
      joiningDate: new Date(joiningDate),
      basicSalary: Number(basicSalary),
      hra: Number(hra),
      otherAllowance: Number(otherAllowance),
      isActive: true,
    });

    clearEmployeeCache();
    res.status(201).json(formatSafeEmployee(newEmployee));
  } catch (error) {
    next(error);
  }
}

// PUT /api/employees/:id - Update employee details without overwriting password unless provided
async function updateEmployee(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const employee = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    const {
      name,
      email,
      password,
      department,
      designation,
      joiningDate,
      basicSalary,
      hra,
      otherAllowance,
    } = req.body;

    const normalizedEmail = email.trim().toLowerCase();
    const duplicateEmail = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: employee._id },
    });

    if (duplicateEmail) {
      return res.status(400).json({ message: 'Another account already uses this email.' });
    }

    employee.name = name.trim();
    employee.email = normalizedEmail;
    employee.department = department.trim();
    employee.designation = designation.trim();
    employee.joiningDate = new Date(joiningDate);
    employee.basicSalary = Number(basicSalary);
    employee.hra = Number(hra);
    employee.otherAllowance = Number(otherAllowance);

    // Only hash and update password when Admin explicitly provides a new one
    if (password && password.trim().length > 0) {
      if (password.trim().length < 6) {
        return res.status(400).json({
          message: 'New password must be at least 6 characters long.',
        });
      }
      employee.password = await bcrypt.hash(password.trim(), 10);
    }

    await employee.save();
    clearEmployeeCache();
    res.json(formatSafeEmployee(employee));
  } catch (error) {
    next(error);
  }
}

// DELETE /api/employees/:id - Soft deactivate employee to preserve historical records
async function deactivateEmployee(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const employee = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    employee.isActive = false;
    await employee.save();
    clearEmployeeCache();

    res.json({
      message: 'Employee deactivated successfully.',
      employee: formatSafeEmployee(employee),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
};
