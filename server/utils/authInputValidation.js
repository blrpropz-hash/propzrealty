/**
 * Shared request validation for P0 auth / admin-user endpoints.
 * Hand-rolled (no Zod) — keep rules aligned with User model + usernameRules.
 */
const mongoose = require('mongoose');
const { isValidUsername, normalizeUsername, USERNAME_RE } = require('./usernameRules');
const { isValidEmail, clampString, PUBLIC_LEAD_LIMITS } = require('./inputValidation');

const AUTH_LIMITS = {
  name: 120,
  passwordMin: 8,
  passwordMax: 128,
  /** Login accepts longer secrets so existing admin passwords are not locked out. */
  loginPasswordMax: 256,
  idTokenMax: 4096,
  usernameMax: 32,
  phoneDigits: 10,
  emailMax: PUBLIC_LEAD_LIMITS.email,
  sessionIdMax: 120,
};

/** Roles an admin may assign via PUT /api/admin/user/:id. Never includes `admin`. */
const ADMIN_ASSIGNABLE_ROLES = Object.freeze(['user', 'agent', 'developer']);

const PROTECTED_USER_FIELDS = Object.freeze([
  'password',
  'email',
  'username',
  'failedLoginAttempts',
  'lockUntil',
  'lastLoginAt',
  'adminMfaEnabled',
  'adminMfaSecret',
  'adminMfaTempSecret',
  'adminMfaTempExpiresAt',
  'adminMfaBackupCodes',
  'shortlist',
  'savedSearches',
  '_id',
  'id',
  'createdAt',
  'updatedAt',
  '__v',
]);

const ADMIN_USER_UPDATE_ALLOWED = Object.freeze(['name', 'phone', 'role']);

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj || {}, key);

const collectUnknownKeys = (input, allowedKeys = []) =>
  Object.keys(input || {}).filter((key) => !allowedKeys.includes(key));

const isValidMongoId = (value) => {
  const id = String(value || '').trim();
  return Boolean(id) && mongoose.Types.ObjectId.isValid(id);
};

const normalizePhoneDigits = (raw) => String(raw || '').replace(/\D/g, '').slice(-AUTH_LIMITS.phoneDigits);

const isValidPhoneDigits = (digits) => /^\d{10}$/.test(String(digits || ''));

/** Firebase ID tokens are JWTs (three base64url segments). */
const isPlausibleIdToken = (value) => {
  if (typeof value !== 'string') return false;
  const token = value.trim();
  if (!token || token.length > AUTH_LIMITS.idTokenMax) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  return parts.every((part) => part.length > 0 && /^[A-Za-z0-9_-]+$/.test(part));
};

/**
 * Customer password policy for signup / password set via Firebase verify.
 * Do not use for login (legacy accounts may be shorter).
 */
const validatePasswordStrength = (password) => {
  if (typeof password !== 'string') {
    return { ok: false, message: 'Password must be a string' };
  }
  if (password.length < AUTH_LIMITS.passwordMin) {
    return {
      ok: false,
      message: `Password must be at least ${AUTH_LIMITS.passwordMin} characters`,
    };
  }
  if (password.length > AUTH_LIMITS.passwordMax) {
    return { ok: false, message: 'Password is too long' };
  }
  if (!password.trim()) {
    return { ok: false, message: 'Password cannot be blank' };
  }
  if (/\s/.test(password)) {
    return { ok: false, message: 'Password cannot contain spaces' };
  }
  return { ok: true };
};

const validateName = (name, { required = false } = {}) => {
  if (name === undefined || name === null) {
    if (required) return { ok: false, message: 'Name is required' };
    return { ok: true, value: undefined };
  }
  if (typeof name !== 'string') {
    return { ok: false, message: 'Name must be a string' };
  }
  const trimmed = name.trim();
  if (required && !trimmed) {
    return { ok: false, message: 'Name is required' };
  }
  if (trimmed.length > AUTH_LIMITS.name) {
    return { ok: false, message: `Name must be at most ${AUTH_LIMITS.name} characters` };
  }
  return { ok: true, value: trimmed };
};

/**
 * Validate PUT /api/admin/user/:id body.
 * Rejects role=admin elevation and protected field mass-assignment.
 */
const parseAdminUserUpdate = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];

  for (const field of PROTECTED_USER_FIELDS) {
    if (hasOwn(input, field)) {
      errors.push(`Field "${field}" cannot be modified`);
    }
  }

  const unknownKeys = collectUnknownKeys(input, ADMIN_USER_UPDATE_ALLOWED);
  if (unknownKeys.length) {
    errors.push(`Unsupported fields: ${unknownKeys.join(', ')}`);
  }

  const payload = {};

  if (hasOwn(input, 'name')) {
    const nameResult = validateName(input.name, { required: true });
    if (!nameResult.ok) errors.push(nameResult.message);
    else payload.name = nameResult.value;
  }

  if (hasOwn(input, 'phone')) {
    if (typeof input.phone !== 'string' && typeof input.phone !== 'number') {
      errors.push('Phone must be a string');
    } else {
      const digits = normalizePhoneDigits(input.phone);
      if (!isValidPhoneDigits(digits)) {
        errors.push('Phone must be a valid 10-digit number');
      } else {
        payload.phone = digits;
      }
    }
  }

  if (hasOwn(input, 'role')) {
    const role = String(input.role || '').trim();
    if (role === 'admin') {
      errors.push('Promoting a user to admin is not allowed');
    } else if (!ADMIN_ASSIGNABLE_ROLES.includes(role)) {
      errors.push(`Role must be one of: ${ADMIN_ASSIGNABLE_ROLES.join(', ')}`);
    } else {
      payload.role = role;
    }
  }

  if (errors.length) {
    return { ok: false, errors, payload: null };
  }

  if (!Object.keys(payload).length) {
    return { ok: false, errors: ['No updatable fields provided'], payload: null };
  }

  return { ok: true, errors: [], payload };
};

/**
 * Validate POST /api/otp/verify-firebase body (before Firebase / DB).
 */
const parseFirebaseVerifyBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];
  const allowed = [
    'idToken',
    'name',
    'phone',
    'mode',
    'password',
    'username',
    'recaptchaToken',
    'captchaToken',
  ];
  const unknownKeys = collectUnknownKeys(input, allowed);
  if (unknownKeys.length) {
    errors.push(`Unsupported fields: ${unknownKeys.join(', ')}`);
  }

  if (!hasOwn(input, 'idToken') || input.idToken === undefined || input.idToken === null || input.idToken === '') {
    errors.push('idToken is required');
  } else if (!isPlausibleIdToken(input.idToken)) {
    errors.push('idToken format is invalid');
  }

  let mode;
  if (hasOwn(input, 'mode') && input.mode !== undefined && input.mode !== null && input.mode !== '') {
    mode = String(input.mode).trim();
    if (mode !== 'login' && mode !== 'signup') {
      errors.push('mode must be login or signup');
    }
  }

  const nameResult = validateName(input.name, { required: mode === 'signup' });
  if (!nameResult.ok) errors.push(nameResult.message);

  let phoneDigits;
  if (hasOwn(input, 'phone') && input.phone !== undefined && input.phone !== null && String(input.phone).trim() !== '') {
    phoneDigits = normalizePhoneDigits(input.phone);
    if (!isValidPhoneDigits(phoneDigits)) {
      errors.push('Phone must be a valid 10-digit number');
    }
  } else if (mode === 'signup' || mode === 'login') {
    errors.push('Phone is required');
  }

  let username;
  if (mode === 'signup') {
    if (!isValidUsername(input.username)) {
      errors.push('Username must be 3–32 characters: lowercase letters, numbers, and underscores only.');
    } else {
      username = normalizeUsername(input.username);
    }
  } else if (hasOwn(input, 'username') && String(input.username || '').trim()) {
    if (!isValidUsername(input.username)) {
      errors.push('Username must be 3–32 characters: lowercase letters, numbers, and underscores only.');
    } else {
      username = normalizeUsername(input.username);
    }
  }

  let password;
  const rawPassword = hasOwn(input, 'password') ? input.password : undefined;
  if (mode === 'signup') {
    if (rawPassword === undefined || rawPassword === null || rawPassword === '') {
      errors.push('Password is required');
    } else {
      const pw = validatePasswordStrength(String(rawPassword));
      if (!pw.ok) errors.push(pw.message);
      else password = String(rawPassword);
    }
  } else if (rawPassword !== undefined && rawPassword !== null && String(rawPassword) !== '') {
    const pw = validatePasswordStrength(String(rawPassword));
    if (!pw.ok) errors.push(pw.message);
    else password = String(rawPassword);
  }

  if (errors.length) {
    return { ok: false, errors, value: null };
  }

  return {
    ok: true,
    errors: [],
    value: {
      idToken: String(input.idToken).trim(),
      name: nameResult.value,
      phone: phoneDigits,
      mode,
      password,
      username,
    },
  };
};

/**
 * Validate POST /api/auth/login body.
 * Returns generic-safe validation errors (no account enumeration).
 */
const parseLoginBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];
  const allowed = ['phone', 'email', 'password', 'username', 'sessionId'];
  const unknownKeys = collectUnknownKeys(input, allowed);
  if (unknownKeys.length) {
    errors.push(`Unsupported fields: ${unknownKeys.join(', ')}`);
  }

  if (!hasOwn(input, 'password') || input.password === undefined || input.password === null || input.password === '') {
    errors.push('Password is required');
  } else if (typeof input.password !== 'string') {
    errors.push('Password must be a string');
  } else if (input.password.length > AUTH_LIMITS.loginPasswordMax) {
    errors.push('Password is too long');
  }

  if (hasOwn(input, 'sessionId') && String(input.sessionId || '').trim().length > AUTH_LIMITS.sessionIdMax) {
    errors.push('sessionId is too long');
  }

  const hasUsername = hasOwn(input, 'username') && String(input.username || '').trim() !== '';
  const hasPhone = hasOwn(input, 'phone') && String(input.phone || '').trim() !== '';
  const hasEmail = hasOwn(input, 'email') && String(input.email || '').trim() !== '';

  if (!hasUsername && !hasPhone && !hasEmail) {
    errors.push('Username, phone number, or email is required');
  }

  let username;
  let phone;
  let email;

  if (hasUsername) {
    const u = String(input.username).trim().toLowerCase();
    if (u.length > AUTH_LIMITS.usernameMax || !USERNAME_RE.test(u)) {
      errors.push('Invalid username format');
    } else {
      username = u;
    }
  } else if (hasPhone) {
    const digits = normalizePhoneDigits(input.phone);
    if (!isValidPhoneDigits(digits)) {
      errors.push('Enter a valid 10-digit phone number');
    } else {
      phone = digits;
    }
  } else if (hasEmail) {
    const normalizedEmail = clampString(String(input.email).trim().toLowerCase(), AUTH_LIMITS.emailMax + 1);
    if (normalizedEmail.length > AUTH_LIMITS.emailMax || !isValidEmail(normalizedEmail)) {
      errors.push('Enter a valid email address');
    } else {
      email = normalizedEmail;
    }
  }

  if (errors.length) {
    return { ok: false, errors, value: null };
  }

  return {
    ok: true,
    errors: [],
    value: {
      username,
      phone,
      email,
      password: String(input.password),
      sessionId: hasOwn(input, 'sessionId') ? String(input.sessionId || '').trim() : undefined,
    },
  };
};

module.exports = {
  AUTH_LIMITS,
  ADMIN_ASSIGNABLE_ROLES,
  PROTECTED_USER_FIELDS,
  ADMIN_USER_UPDATE_ALLOWED,
  isValidMongoId,
  isPlausibleIdToken,
  isValidPhoneDigits,
  normalizePhoneDigits,
  validatePasswordStrength,
  validateName,
  parseAdminUserUpdate,
  parseFirebaseVerifyBody,
  parseLoginBody,
  collectUnknownKeys,
  hasOwn,
};
