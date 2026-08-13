#!/usr/bin/env node
/**
 * Task 3A security checks — P0 admin role + auth input validation.
 * No DB / Firebase required for parser + middleware assertions.
 * Run: cd server && node scripts/task3aSecurityCheck.js
 */

const assert = require('assert');
const { isProduction } = require('../config/env');

const failures = [];
const checks = [];

const check = (label, fn) => {
  checks.push({ label, fn });
};

const plausibleIdToken = () => {
  const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({ sub: 'test', phone_number: '+919876543210' })}.signature`;
};

check('admin: reject role elevation to admin', () => {
  const { parseAdminUserUpdate } = require('../utils/authInputValidation');
  const result = parseAdminUserUpdate({ role: 'admin' });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /admin/i.test(e)));
});

check('admin: reject unauthorized role values', () => {
  const { parseAdminUserUpdate } = require('../utils/authInputValidation');
  const result = parseAdminUserUpdate({ role: 'superadmin' });
  assert.strictEqual(result.ok, false);
});

check('admin: allow assignable roles user/agent/developer', () => {
  const { parseAdminUserUpdate, ADMIN_ASSIGNABLE_ROLES } = require('../utils/authInputValidation');
  for (const role of ADMIN_ASSIGNABLE_ROLES) {
    const result = parseAdminUserUpdate({ role });
    assert.strictEqual(result.ok, true, `expected role ${role} to be allowed`);
    assert.strictEqual(result.payload.role, role);
  }
});

check('admin: reject unknown request fields', () => {
  const { parseAdminUserUpdate } = require('../utils/authInputValidation');
  const result = parseAdminUserUpdate({ name: 'Ada', isGod: true });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /Unsupported fields/i.test(e)));
});

check('admin: reject protected account fields', () => {
  const { parseAdminUserUpdate } = require('../utils/authInputValidation');
  const result = parseAdminUserUpdate({
    name: 'Ada',
    password: 'secret-should-not-apply',
    email: 'evil@example.com',
    username: 'hacker',
    adminMfaEnabled: true,
  });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /password/i.test(e)));
  assert.ok(result.errors.some((e) => /email/i.test(e)));
  assert.ok(!JSON.stringify(result).includes('secret-should-not-apply') || result.payload === null);
});

check('admin: updateUser controller blocks promotion (mocked)', async () => {
  const User = require('../models/User');
  const { updateUser } = require('../controllers/userController');
  const originalFindById = User.findById;
  const originalFindByIdAndUpdate = User.findByIdAndUpdate;

  User.findById = async () => ({ _id: '507f1f77bcf86cd799439011', role: 'user', name: 'Buyer' });
  User.findByIdAndUpdate = async () => {
    throw new Error('findByIdAndUpdate must not run for admin elevation');
  };

  const req = {
    params: { id: '507f1f77bcf86cd799439011' },
    body: { role: 'admin' },
    user: { _id: '507f1f77bcf86cd799439099', role: 'admin' },
  };
  let captured;
  const next = (err) => {
    captured = err;
  };

  await updateUser(req, {}, next);
  User.findById = originalFindById;
  User.findByIdAndUpdate = originalFindByIdAndUpdate;

  assert.ok(captured);
  assert.strictEqual(captured.statusCode, 400);
  assert.ok(captured.errors.some((e) => /admin/i.test(e)));
});

check('admin: updateUser allows agent role (mocked)', async () => {
  const User = require('../models/User');
  const { updateUser } = require('../controllers/userController');
  const originalFindById = User.findById;
  const originalFindByIdAndUpdate = User.findByIdAndUpdate;

  let updateArg;
  User.findById = () => ({
    select: async () => ({ _id: '507f1f77bcf86cd799439011', role: 'user', name: 'Buyer' }),
  });
  User.findByIdAndUpdate = (_id, payload) => {
    updateArg = payload;
    const doc = { _id: '507f1f77bcf86cd799439011', ...payload, name: 'Buyer' };
    return {
      select: async () => doc,
    };
  };

  const req = {
    params: { id: '507f1f77bcf86cd799439011' },
    body: { role: 'agent' },
    user: { _id: '507f1f77bcf86cd799439099', role: 'admin' },
  };
  let status;
  let body;
  const res = {
    status(code) {
      status = code;
      return this;
    },
    json(payload) {
      body = payload;
      return payload;
    },
  };

  await updateUser(req, res, (err) => {
    throw err || new Error('unexpected next');
  });
  User.findById = originalFindById;
  User.findByIdAndUpdate = originalFindByIdAndUpdate;

  assert.deepStrictEqual(updateArg, { role: 'agent' });
  assert.strictEqual(status, 200);
  assert.strictEqual(body.data.role, 'agent');
});

check('firebase: missing idToken', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({ mode: 'login', phone: '9876543210' });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /idToken/i.test(e)));
});

check('firebase: invalid idToken format', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({ idToken: 'not-a-jwt', phone: '9876543210', mode: 'login' });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /idToken/i.test(e)));
});

check('firebase: empty name on signup', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({
    idToken: plausibleIdToken(),
    name: '   ',
    phone: '9876543210',
    mode: 'signup',
    username: 'buyer_one',
    password: 'StrongPass1',
  });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /Name/i.test(e)));
});

check('firebase: excessively long name', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({
    idToken: plausibleIdToken(),
    name: 'A'.repeat(200),
    phone: '9876543210',
    mode: 'signup',
    username: 'buyer_one',
    password: 'StrongPass1',
  });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /Name/i.test(e)));
});

check('firebase: invalid username', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({
    idToken: plausibleIdToken(),
    name: 'Ada Lovelace',
    phone: '9876543210',
    mode: 'signup',
    username: 'Admin',
    password: 'StrongPass1',
  });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /Username/i.test(e)));
});

check('firebase: weak password', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({
    idToken: plausibleIdToken(),
    name: 'Ada Lovelace',
    phone: '9876543210',
    mode: 'signup',
    username: 'buyer_one',
    password: '123',
  });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /Password/i.test(e)));
  assert.ok(!JSON.stringify(result.errors).includes('123') || result.errors.every((e) => !e.includes('password value')));
});

check('firebase: missing phone on login mode', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({
    idToken: plausibleIdToken(),
    mode: 'login',
  });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /Phone/i.test(e)));
});

check('firebase: invalid phone', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({
    idToken: plausibleIdToken(),
    mode: 'login',
    phone: '12',
  });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /Phone/i.test(e)));
});

check('firebase: valid signup request parses', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({
    idToken: plausibleIdToken(),
    name: 'Ada Lovelace',
    phone: '9876543210',
    mode: 'signup',
    username: 'buyer_one',
    password: 'StrongPass1',
  });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.value.username, 'buyer_one');
  assert.strictEqual(result.value.phone, '9876543210');
});

check('firebase: valid legacy OTP request (no mode/password)', () => {
  const { parseFirebaseVerifyBody } = require('../utils/authInputValidation');
  const result = parseFirebaseVerifyBody({
    idToken: plausibleIdToken(),
    name: 'Ada',
    phone: '9876543210',
  });
  assert.strictEqual(result.ok, true);
});

check('recaptcha: production fails closed when secret missing', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevSecret = process.env.RECAPTCHA_SECRET_KEY;
  process.env.NODE_ENV = 'production';
  delete process.env.RECAPTCHA_SECRET_KEY;

  // Re-require modules that cache isProduction / secret helpers.
  delete require.cache[require.resolve('../config/env')];
  delete require.cache[require.resolve('../utils/recaptcha')];
  delete require.cache[require.resolve('../middleware/recaptchaMiddleware')];

  const { requireRecaptcha } = require('../middleware/recaptchaMiddleware');
  const mw = requireRecaptcha('otp_verify');
  let status;
  let body;
  await mw(
    { headers: {}, body: {} },
    {
      status(code) {
        status = code;
        return this;
      },
      json(payload) {
        body = payload;
        return payload;
      },
    },
    () => {
      throw new Error('next() must not be called when production secret is missing');
    },
  );

  process.env.NODE_ENV = prevNodeEnv;
  if (prevSecret === undefined) delete process.env.RECAPTCHA_SECRET_KEY;
  else process.env.RECAPTCHA_SECRET_KEY = prevSecret;
  delete require.cache[require.resolve('../config/env')];
  delete require.cache[require.resolve('../utils/recaptcha')];
  delete require.cache[require.resolve('../middleware/recaptchaMiddleware')];

  assert.strictEqual(status, 503);
  assert.ok(/Security verification/i.test(body.message));
  // Ensure we restored env module for later checks
  assert.strictEqual(typeof isProduction, 'boolean');
});

check('login: invalid email', () => {
  const { parseLoginBody } = require('../utils/authInputValidation');
  const result = parseLoginBody({ email: 'not-an-email', password: 'whatever' });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /email/i.test(e)));
});

check('login: invalid phone', () => {
  const { parseLoginBody } = require('../utils/authInputValidation');
  const result = parseLoginBody({ phone: '123', password: 'whatever' });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /phone/i.test(e)));
});

check('login: excessively long input', () => {
  const { parseLoginBody } = require('../utils/authInputValidation');
  const result = parseLoginBody({
    username: 'a'.repeat(64),
    password: 'x'.repeat(300),
  });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.length >= 1);
});

check('login: missing password', () => {
  const { parseLoginBody } = require('../utils/authInputValidation');
  const result = parseLoginBody({ phone: '9876543210' });
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some((e) => /Password is required/i.test(e)));
});

check('login: valid login body', () => {
  const { parseLoginBody } = require('../utils/authInputValidation');
  const result = parseLoginBody({ phone: '9876543210', password: 'any-existing' });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.value.phone, '9876543210');
});

check('login: controller returns generic auth failure (mocked)', async () => {
  const User = require('../models/User');
  const { login } = require('../controllers/authController');
  const originalFindOne = User.findOne;
  User.findOne = () => ({
    select: async () => null,
  });

  let captured;
  await login(
    { body: { phone: '9876543210', password: 'wrong-password' }, headers: {} },
    {},
    (err) => {
      captured = err;
    },
  );
  User.findOne = originalFindOne;

  assert.strictEqual(captured.statusCode, 401);
  assert.strictEqual(captured.message, 'Invalid username/phone/email or password');
});

async function main() {
  for (const { label, fn } of checks) {
    try {
      await fn();
      console.log(`PASS  ${label}`);
    } catch (err) {
      failures.push({ label, err });
      console.error(`FAIL  ${label}`);
      console.error(`      ${err && err.stack ? err.stack : err}`);
    }
  }

  console.log('');
  if (failures.length) {
    console.error(`${failures.length} check(s) failed`);
    process.exit(1);
  }
  console.log(`All ${checks.length} Task 3A checks passed`);
}

main();
