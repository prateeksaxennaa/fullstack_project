const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { getHealthStatus } = require('./controllers/healthController');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { sanitizeInput } = require('./middleware/sanitize');
const { verifyCsrf } = require('./middleware/csrf');

const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employees');
const attendanceRoutes = require('./routes/attendance');
const leaveRoutes = require('./routes/leaves');
const payrollRoutes = require('./routes/payroll');

const app = express();

// Trust the first proxy hop (e.g. Render) in production so rate limiting uses client IPs
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security and request parsing middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
    exposedHeaders: ['X-Cache'],
  })
);
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());
app.use(sanitizeInput);

// Health check route
app.get('/api/health', getHealthStatus);

// CSRF verification for cookie-authenticated state-changing requests
app.use('/api', verifyCsrf);

// Application API routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/payroll', payrollRoutes);

// Centralized error handling middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;
