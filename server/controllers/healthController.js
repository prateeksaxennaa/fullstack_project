const mongoose = require('mongoose');

function getHealthStatus(req, res) {
  const dbReady = mongoose.connection.readyState === 1;
  res.json({
    status: 'ok',
    message: 'Payroll & HR API is running',
    database: dbReady ? 'connected' : 'disconnected',
  });
}

module.exports = { getHealthStatus };
