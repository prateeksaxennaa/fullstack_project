const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { employeeCache, clearEmployeeCache } = require('../config/cache');
const { generateEmployeeId } = require('../utils/idGenerator');
const { escapeRegex } = require('../utils/regexUtils');
const { getPaginationParams } = require('../utils/dateUtils');
const { disconnectUserSockets } = require('../config/socket');

function formatSafeEmployee(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
}

// GET /api/employees - List employees with search, department, status filter, and pagination
async function getEmployees(req, res, next) {
  try {
    const { search = '', department = '', status = 'active' } = req.query;
    const normalizedStatus = ['active', 'inactive', 'all'].includes(status) ? status : 'active';
    const { page, limit } = getPaginationParams(req.query, 5, 100);

    const cacheKey = `employees:${normalizedStatus}:${search.trim().toLowerCase()}:${
      department.trim() || 'All'
    }:${page}:${limit}`;
    const cachedData = employeeCache.get(cacheKey);

    if (cachedData) {
      res.set('X-Cache', 'HIT');
      return res.json(cachedData);
    }

    const filter = { role: 'employee' };
    if (normalizedStatus === 'active') {
      filter.isActive = true;
    } else if (normalizedStatus === 'inactive') {
      filter.isActive = false;
    }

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

    const departments = await User.distinct('department', { role: 'employee' });

    const responsePayload = {
      employees,
      total,
      page: safePage,
      limit,
      totalPages,
      status: normalizedStatus,
      departments: departments.filter(Boolean).sort(),
    };

    employeeCache.set(cacheKey, responsePayload);
    res.set('X-Cache', 'MISS');
    res.json(responsePayload);
  } catch (error) {
    next(error);
  }
}

// GET /api/employees/options - Lightweight active employee list for Payroll selector
async function getEmployeeOptions(req, res, next) {
  try {
    const search = (req.query.search || '').trim();
    const filter = { role: 'employee', isActive: true };

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { employeeId: regex }, { department: regex }];
    }

    const employees = await User.find(filter)
      .select('name employeeId department designation basicSalary hra otherAllowance isActive')
      .sort({ employeeId: 1 });

    res.json({ employees });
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

// POST /api/employees - Create a new active employee account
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
      return res.status(409).json({ message: 'An account with this email already exists.' });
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
      return res.status(409).json({ message: 'Another account already uses this email.' });
    }

    employee.name = name.trim();
    employee.email = normalizedEmail;
    employee.department = department.trim();
    employee.designation = designation.trim();
    employee.joiningDate = new Date(joiningDate);
    employee.basicSalary = Number(basicSalary);
    employee.hra = Number(hra);
    employee.otherAllowance = Number(otherAllowance);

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
    disconnectUserSockets(employee._id);

    res.json({
      message: 'Employee deactivated successfully.',
      employee: formatSafeEmployee(employee),
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/employees/:id/activate - Activate or reactivate an employee account
async function activateEmployee(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const employee = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    employee.isActive = true;
    await employee.save();
    clearEmployeeCache();

    res.json({
      message: 'Employee activated successfully.',
      employee: formatSafeEmployee(employee),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getEmployees,
  getEmployeeOptions,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
  activateEmployee,
};
