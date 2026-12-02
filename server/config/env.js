function validateEnv() {
  const requiredVars = ['MONGO_URI', 'JWT_SECRET'];
  const missing = requiredVars.filter(
    (name) => !process.env[name] || !String(process.env[name]).trim()
  );

  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }

  if (process.env.NODE_ENV === 'production') {
    if (!process.env.CLIENT_URL || !String(process.env.CLIENT_URL).trim()) {
      throw new Error('CLIENT_URL is required in production.');
    }
    if (
      process.env.JWT_SECRET === 'change_this_to_a_strong_secret_key' ||
      process.env.JWT_SECRET.length < 16
    ) {
      throw new Error('JWT_SECRET must be a strong secret (at least 16 characters) in production.');
    }
  }
}

module.exports = { validateEnv };
