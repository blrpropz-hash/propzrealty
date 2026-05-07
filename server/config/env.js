const DEFAULT_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
];

const INSECURE_JWT_SECRETS = new Set([
  'change_me_to_a_long_random_string',
  'your-super-secret-jwt-key-change-this-in-production-123456',
  'changeme',
  'secret',
]);

const INSECURE_ADMIN_PASSWORDS = new Set([
  'admin123',
  'ChangeMe123!',
  'propz@2026',
]);

const parseList = (value) =>
  String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const isProduction = process.env.NODE_ENV === 'production';

const getMongoUri = () =>
  String(process.env.MONGO_URI || process.env.MONGODB_URI || '').trim();

const getListenPort = () => {
  const raw = process.env.PORT;
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return 5000;
  }
  const n = Number(String(raw).trim());
  if (!Number.isInteger(n) || n < 1 || n > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return n;
};

/** Fail fast with a clear list of missing vars (works with hPanel-injected env; .env is optional). */
const validateRequiredEnvironment = () => {
  const errors = [];

  if (!getMongoUri()) {
    errors.push('MONGO_URI or MONGODB_URI is required');
  }

  if (isProduction) {
    const cors = parseList(process.env.CORS_ORIGIN);
    if (cors.length === 0) {
      errors.push('CORS_ORIGIN is required in production (comma-separated origins, no spaces)');
    }

    const fp = String(process.env.FIREBASE_PROJECT_ID || '').trim();
    const fe = String(process.env.FIREBASE_CLIENT_EMAIL || '').trim();
    const fk = String(process.env.FIREBASE_PRIVATE_KEY || '').trim();
    if (!fp) errors.push('FIREBASE_PROJECT_ID is required in production');
    if (!fe) errors.push('FIREBASE_CLIENT_EMAIL is required in production');
    if (!fk) errors.push('FIREBASE_PRIVATE_KEY is required in production');

    const r2Account = String(process.env.R2_ACCOUNT_ID || '').trim();
    const r2Endpoint = String(process.env.R2_ENDPOINT || '').trim();
    if (!r2Account && !r2Endpoint) {
      errors.push('R2_ACCOUNT_ID or R2_ENDPOINT is required in production (Cloudflare R2)');
    }
    if (!String(process.env.R2_BUCKET || '').trim()) {
      errors.push('R2_BUCKET is required in production');
    }
    if (!String(process.env.R2_ACCESS_KEY_ID || '').trim()) {
      errors.push('R2_ACCESS_KEY_ID is required in production');
    }
    if (!String(process.env.R2_SECRET_ACCESS_KEY || '').trim()) {
      errors.push('R2_SECRET_ACCESS_KEY is required in production');
    }
  }

  if (errors.length) {
    throw new Error(`Environment validation failed:\n  - ${errors.join('\n  - ')}`);
  }
};

const isTruthy = (value) => ['1', 'true', 'yes', 'on'].includes(String(value || '').toLowerCase());

const getAllowedOrigins = () => {
  const configuredOrigins = parseList(process.env.CORS_ORIGIN);

  if (configuredOrigins.length > 0) {
    return configuredOrigins;
  }

  if (isProduction) {
    throw new Error('Missing CORS_ORIGIN in production environment');
  }

  return DEFAULT_DEV_ORIGINS;
};

const getTrustProxySetting = () => {
  const value = String(process.env.TRUST_PROXY || '').trim();

  if (!value) {
    return undefined;
  }

  if (/^\d+$/.test(value)) {
    return Number(value);
  }

  return isTruthy(value);
};

const assertSecureEnvironment = () => {
  const jwtSecret = String(process.env.JWT_SECRET || '').trim();
  if (!jwtSecret) {
    throw new Error('Missing JWT_SECRET in environment');
  }

  if (jwtSecret.length < 32 || INSECURE_JWT_SECRETS.has(jwtSecret)) {
    throw new Error('JWT_SECRET must be at least 32 characters and not use a placeholder value');
  }

  if (isProduction && isTruthy(process.env.BYPASS_OTP)) {
    throw new Error('BYPASS_OTP cannot be enabled in production');
  }

  if (isProduction && isTruthy(process.env.ADMIN_RESET_PASSWORD)) {
    throw new Error('ADMIN_RESET_PASSWORD must be false in production');
  }

  const adminPassword = String(process.env.ADMIN_PASSWORD || '').trim();
  if (isProduction && adminPassword && INSECURE_ADMIN_PASSWORDS.has(adminPassword)) {
    throw new Error('ADMIN_PASSWORD uses an insecure default value');
  }

  getAllowedOrigins();
};

/** Public email/password auth disabled in production; admin may still use password on /api/auth/login. */
const isPasswordAuthDisabled = () => {
  // Phone+password login is now the primary login method — never disable it.
  // Only the old email-based registration flow is blocked in production.
  return isTruthy(process.env.DISABLE_PASSWORD_AUTH);
};

module.exports = {
  assertSecureEnvironment,
  getAllowedOrigins,
  getListenPort,
  getMongoUri,
  getTrustProxySetting,
  isProduction,
  isPasswordAuthDisabled,
  validateRequiredEnvironment,
};
