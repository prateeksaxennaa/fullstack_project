const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const request = require('supertest');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const Counter = require('../models/Counter');
const { clearEmployeeCache, closeEmployeeCache } = require('../config/cache');

const TEST_DB_URI =
  process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/payroll_hr_test';

function assertSafeTestDatabase(uri) {
  const dbName = uri.split('/').pop().split('?')[0];
  if (!dbName.endsWith('_test')) {
    throw new Error(`Refusing to run destructive tests on non-test database: ${dbName}`);
  }
}

async function connectTestDB() {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_jest_suite_12345';
  process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
  process.env.LOGIN_RATE_LIMIT_MAX = process.env.LOGIN_RATE_LIMIT_MAX || '12';
  process.env.REGISTER_RATE_LIMIT_MAX = process.env.REGISTER_RATE_LIMIT_MAX || '20';

  assertSafeTestDatabase(TEST_DB_URI);
  await mongoose.connect(TEST_DB_URI);
}

async function clearTestDB() {
  clearEmployeeCache();
  await Promise.all([
    User.deleteMany({}),
    Attendance.deleteMany({}),
    Leave.deleteMany({}),
    Payroll.deleteMany({}),
    Counter.deleteMany({}),
  ]);
}

async function closeTestDB() {
  await clearTestDB();
  closeEmployeeCache();
  await mongoose.connection.close();
}

async function createSeedUser({
  name,
  email,
  password,
  role = 'employee',
  employeeId,
  department = 'Engineering',
  designation = 'Developer',
  basicSalary = 40000,
  hra = 12000,
  otherAllowance = 5000,
  isActive = true,
}) {
  const hashedPassword = await bcrypt.hash(password, 10);
  return User.create({
    name,
    email,
    password: hashedPassword,
    role,
    employeeId,
    department,
    designation,
    joiningDate: new Date('2025-01-01'),
    basicSalary,
    hra,
    otherAllowance,
    isActive,
  });
}

async function createAuthenticatedAgent(app, email, password) {
  const agent = request.agent(app);
  const csrfRes = await agent.get('/api/auth/csrf-token');
  const csrfToken = csrfRes.body.csrfToken;
  await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', csrfToken)
    .send({ email, password })
    .expect(200);
  return { agent, csrfToken };
}

module.exports = {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  createSeedUser,
  createAuthenticatedAgent,
};
