const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    employeeName: {
      type: String,
      required: true,
    },
    employeeDepartment: {
      type: String,
      required: true,
    },
    employeeDesignation: {
      type: String,
      required: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
    },
    basicSalary: {
      type: Number,
      required: true,
      min: 0,
    },
    hra: {
      type: Number,
      required: true,
      min: 0,
    },
    otherAllowance: {
      type: Number,
      required: true,
      min: 0,
    },
    bonus: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    workingDays: {
      type: Number,
      required: true,
      min: 1,
    },
    unpaidLeaveDays: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    unpaidLeaveDeduction: {
      type: Number,
      required: true,
      min: 0,
    },
    otherDeductions: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    grossSalary: {
      type: Number,
      required: true,
      min: 0,
    },
    netSalary: {
      type: Number,
      required: true,
      min: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

// Prevent duplicate payroll entries for the same employee in the same month and year
payrollSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Payroll', payrollSchema);
