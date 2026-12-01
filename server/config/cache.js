const NodeCache = require('node-cache');

const employeeCache = new NodeCache({
  stdTTL: Number(process.env.EMPLOYEE_CACHE_TTL) || 60,
  checkperiod: 120,
});

function clearEmployeeCache() {
  employeeCache.flushAll();
}

module.exports = {
  employeeCache,
  clearEmployeeCache,
};
