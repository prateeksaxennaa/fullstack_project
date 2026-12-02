// Recursively remove MongoDB operator keys ($...) or dotted keys to prevent NoSQL operator injection
function stripUnsafeKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripUnsafeKeys);
  }

  if (value !== null && typeof value === 'object') {
    const cleanObj = {};
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      cleanObj[key] = stripUnsafeKeys(value[key]);
    }
    return cleanObj;
  }

  return value;
}

function sanitizeInput(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripUnsafeKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripUnsafeKeys(req.query);
  }
  next();
}

module.exports = { sanitizeInput };
