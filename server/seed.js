const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Attendance = require('./models/Attendance');
const Leave = require('./models/Leave');
const Payroll = require('./models/Payroll');
const { syncEmployeeCounterAtLeast } = require('./utils/idGenerator');
const { getKolkataDateString, getDaysInMonth } = require('./utils/dateUtils');

dotenv.config();

async function ensureUser(userData) {
  const existing = await User.findOne({ email: userData.email });
  if (existing) {
    console.log(`Account already exists: ${userData.email}. Skipping.`);
    return existing;
  }

  const hashedPassword = await bcrypt.hash(userData.plainPassword, 10);
  const created = await User.create({
    name: userData.name,
    email: userData.email,
    password: hashedPassword,
    role: userData.role,
    employeeId: userData.employeeId,
    department: userData.department,
    designation: userData.designation,
    joiningDate: userData.joiningDate,
    basicSalary: userData.basicSalary,
    hra: userData.hra,
    otherAllowance: userData.otherAllowance,
    isActive: true,
  });
  console.log(`Seeded ${userData.role} account: ${userData.email}`);
  return created;
}

async function seedAccountsAndDemoData() {
  await connectDB();

  try {
    const admin = await ensureUser({
      name: 'HR Administrator',
      email: 'admin@technova.com',
      plainPassword: 'Admin@123',
      role: 'admin',
      employeeId: 'EMP001',
      department: 'Human Resources',
      designation: 'HR Manager',
      joiningDate: new Date('2024-01-10'),
      basicSalary: 60000,
      hra: 20000,
      otherAllowance: 10000,
    });

    const rahul = await ensureUser({
      name: 'Rahul Sharma',
      email: 'rahul@technova.com',
      plainPassword: 'Rahul@123',
      role: 'employee',
      employeeId: 'EMP002',
      department: 'Engineering',
      designation: 'Software Developer',
      joiningDate: new Date('2024-06-01'),
      basicSalary: 40000,
      hra: 12000,
      otherAllowance: 5000,
    });

    const priya = await ensureUser({
      name: 'Priya Nair',
      email: 'priya@technova.com',
      plainPassword: 'Priya@123',
      role: 'employee',
      employeeId: 'EMP003',
      department: 'Design',
      designation: 'UI Designer',
      joiningDate: new Date('2025-01-15'),
      basicSalary: 35000,
      hra: 10000,
      otherAllowance: 4000,
    });

    await ensureUser({
      name: 'Arjun Verma',
      email: 'arjun@technova.com',
      plainPassword: 'Arjun@123',
      role: 'employee',
      employeeId: 'EMP004',
      department: 'Finance',
      designation: 'Payroll Analyst',
      joiningDate: new Date('2025-03-01'),
      basicSalary: 38000,
      hra: 11000,
      otherAllowance: 4500,
    });

    await syncEmployeeCounterAtLeast(4);

    // Seed one completed attendance log from yesterday for Rahul and Priya (idempotent)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const yesterdayStr = getKolkataDateString(yesterday);

    for (const emp of [rahul, priya]) {
      const existingAttendance = await Attendance.findOne({
        employeeId: emp._id,
        date: yesterdayStr,
      });
      if (!existingAttendance) {
        const checkInTime = new Date(`${yesterdayStr}T09:30:00+05:30`);
        const checkOutTime = new Date(`${yesterdayStr}T18:15:00+05:30`);
        await Attendance.create({
          employeeId: emp._id,
          date: yesterdayStr,
          checkIn: checkInTime,
          checkOut: checkOutTime,
        });
        console.log(`Seeded attendance for ${emp.employeeId} (${yesterdayStr})`);
      }
    }

    // Determine previous month for synthetic historical leave & payroll demonstration
    const todayStr = getKolkataDateString();
    const currentYear = Number(todayStr.slice(0, 4));
    const currentMonth = Number(todayStr.slice(5, 7));
    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    const prevMonthPadded = String(prevMonth).padStart(2, '0');

    // Seed 1 approved Unpaid Leave for Rahul in previous month (idempotent)
    const existingApprovedLeave = await Leave.findOne({
      employeeId: rahul._id,
      status: 'approved',
      leaveType: 'Unpaid Leave',
    });
    if (!existingApprovedLeave) {
      await Leave.create({
        employeeId: rahul._id,
        leaveType: 'Unpaid Leave',
        startDate: `${prevYear}-${prevMonthPadded}-10`,
        endDate: `${prevYear}-${prevMonthPadded}-11`,
        days: 2,
        reason: 'Demo approved unpaid leave for payroll deduction preview',
        status: 'approved',
        reviewedBy: admin._id,
        reviewedAt: new Date(),
      });
      console.log('Seeded approved Unpaid Leave for Rahul.');
    }

    // Seed 1 pending Casual Leave for Priya next week (idempotent)
    const nextWeekStart = getKolkataDateString(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    const nextWeekEnd = getKolkataDateString(new Date(Date.now() + 8 * 24 * 60 * 60 * 1000));
    const existingPendingLeave = await Leave.findOne({
      employeeId: priya._id,
      status: 'pending',
    });
    if (!existingPendingLeave) {
      await Leave.create({
        employeeId: priya._id,
        leaveType: 'Casual Leave',
        startDate: nextWeekStart,
        endDate: nextWeekEnd,
        days: 2,
        reason: 'Family function (demo pending request)',
        status: 'pending',
      });
      console.log('Seeded pending Casual Leave for Priya.');
    }

    // Seed 1 previous-month Payroll snapshot for Rahul (idempotent)
    const existingPayroll = await Payroll.findOne({
      employeeId: rahul._id,
      month: prevMonth,
      year: prevYear,
    });
    if (!existingPayroll) {
      const workingDays = getDaysInMonth(prevMonth, prevYear);
      const grossSalary = Number(
        (rahul.basicSalary + rahul.hra + rahul.otherAllowance).toFixed(2)
      );
      const unpaidLeaveDays = 2;
      const unpaidLeaveDeduction = Number(
        ((grossSalary / workingDays) * unpaidLeaveDays).toFixed(2)
      );
      const netSalary = Number((grossSalary - unpaidLeaveDeduction).toFixed(2));

      await Payroll.create({
        employeeId: rahul._id,
        employeeName: rahul.name,
        employeeDepartment: rahul.department,
        employeeDesignation: rahul.designation,
        month: prevMonth,
        year: prevYear,
        basicSalary: rahul.basicSalary,
        hra: rahul.hra,
        otherAllowance: rahul.otherAllowance,
        bonus: 0,
        workingDays,
        unpaidLeaveDays,
        unpaidLeaveDeduction,
        otherDeductions: 0,
        grossSalary,
        netSalary,
        createdBy: admin._id,
      });
      console.log(`Seeded previous-month Payroll snapshot (${prevMonth}/${prevYear}) for Rahul.`);
    }
  } catch (error) {
    console.error('Error seeding database:', error.message);
  } finally {
    await mongoose.connection.close();
  }
}

seedAccountsAndDemoData();
