const jwt = require('jsonwebtoken');
const User = require('../models/User');

function parseCookieHeader(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(';')) {
    const separatorIdx = part.indexOf('=');
    if (separatorIdx === -1) continue;
    const key = part.slice(0, separatorIdx).trim();
    const val = part.slice(separatorIdx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
}

// Shared helper used by both HTTP protect middleware and Socket.IO handshake auth
async function authenticateToken(token) {
  if (!token) {
    return { error: 'Not authorized. Please log in.', status: 401 };
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return { error: 'User account not found.', status: 401 };
    }

    if (!user.isActive) {
      return { error: 'Account is deactivated. Please contact Admin.', status: 403 };
    }

    return { user };
  } catch (error) {
    return { error: 'Invalid or expired session. Please log in again.', status: 401 };
  }
}

// Verify JWT from HTTP-only cookie and attach authenticated user to req.user
async function protect(req, res, next) {
  const token = req.cookies?.token;
  const result = await authenticateToken(token);

  if (result.error) {
    return res.status(result.status).json({ message: result.error });
  }

  req.user = result.user;
  next();
}

// Restrict access to Admin role only
function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin permission required.' });
  }
  next();
}

module.exports = {
  parseCookieHeader,
  authenticateToken,
  protect,
  adminOnly,
};
