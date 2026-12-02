const crypto = require('crypto');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getCookieSettings() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function signCsrfSecret(secret) {
  return crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(secret)
    .digest('hex');
}

// GET /api/auth/csrf-token - Issue HttpOnly secret cookie + HMAC-signed token for X-CSRF-Token header
function issueCsrfToken(req, res) {
  let csrfSecret = req.cookies?.csrfSecret;
  if (!csrfSecret) {
    csrfSecret = crypto.randomBytes(24).toString('hex');
    res.cookie('csrfSecret', csrfSecret, getCookieSettings());
  }
  res.json({ csrfToken: signCsrfSecret(csrfSecret) });
}

// Verify X-CSRF-Token header matches the signed HttpOnly csrfSecret cookie on mutating requests
function verifyCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const csrfSecret = req.cookies?.csrfSecret;
  const headerToken = req.get('x-csrf-token');

  if (!csrfSecret || !headerToken) {
    return res.status(403).json({ message: 'Missing or invalid CSRF token.' });
  }

  const expectedToken = signCsrfSecret(csrfSecret);
  const actualBuf = Buffer.from(String(headerToken));
  const expectedBuf = Buffer.from(expectedToken);

  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return res.status(403).json({ message: 'Invalid CSRF token.' });
  }

  return next();
}

module.exports = { issueCsrfToken, verifyCsrf };
