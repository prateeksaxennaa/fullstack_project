const NodeCache = require('node-cache');

const employeeCache = new NodeCache({
  stdTTL: Number(process.env.EMPLOYEE_CACHE_TTL) || 60,
  checkperiod: process.env.NODE_ENV === 'test' ? 0 : 120,
});

function clearEmployeeCache() {
  employeeCache.flushAll();
}

function closeEmployeeCache() {
  employeeCache.close();
}

module.exports = {
  employeeCache,
  clearEmployeeCache,
  closeEmployeeCache,
};
