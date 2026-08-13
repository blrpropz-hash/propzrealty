/**
 * Task 6 — error handling & information leakage checks (no network, no DB required).
 */
const assert = require('assert');
const http = require('http');
const express = require('express');
const {
  GENERIC_SERVER_MESSAGE,
  toSafeClientError,
  looksSensitive,
  safeUploadFailureMessage,
  redactForLog,
} = require('../utils/safeClientError');
const { errorHandler, notFound } = require('../middleware/errorMiddleware');

let passed = 0;
let failed = 0;

const check = (name, fn) => {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed += 1;
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(`      ${err && err.stack ? err.stack : err}`);
  }
};

const assertNoLeak = (payload, label = 'payload') => {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  assert.ok(!/stack/i.test(text) || !/"stack"\s*:/.test(text), `${label} must not include stack field`);
  assert.ok(!looksSensitive(text), `${label} must not look sensitive: ${text.slice(0, 200)}`);
  assert.ok(!/mongodb(\+srv)?:\/\//i.test(text), `${label} must not include mongo URI`);
  assert.ok(!/BEGIN PRIVATE KEY/i.test(text), `${label} must not include private key`);
  assert.ok(!/\/Users\//.test(text), `${label} must not include filesystem path`);
  assert.ok(!/node_modules\//.test(text), `${label} must not include node_modules path`);
  assert.ok(!/Bearer\s+[A-Za-z0-9._\-]+/i.test(text), `${label} must not include bearer token`);
};

const runThroughErrorHandler = (err) =>
  new Promise((resolve, reject) => {
    const app = express();
    app.get('/boom', (_req, _res, next) => next(err));
    app.use(notFound);
    app.use(errorHandler);
    const server = app.listen(0, async () => {
      try {
        const port = server.address().port;
        const res = await fetch(`http://127.0.0.1:${port}/boom`);
        const body = await res.json().catch(() => ({}));
        resolve({ status: res.status, body });
      } catch (e) {
        reject(e);
      } finally {
        server.close();
      }
    });
  });

const runAsync = async (name, fn) => {
  try {
    await fn();
    console.log(`PASS  ${name}`);
    passed += 1;
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(`      ${err && err.stack ? err.stack : err}`);
  }
};

(async () => {
  check('helper: Mongo-like error sanitized', () => {
    const err = new Error('connect ECONNREFUSED 127.0.0.1:27017');
    err.name = 'MongoServerError';
    const safe = toSafeClientError(err);
    assert.strictEqual(safe.statusCode, 500);
    assert.strictEqual(safe.message, GENERIC_SERVER_MESSAGE);
    assertNoLeak(safe);
  });

  check('helper: CastError → 400 without path leak', () => {
    const err = new Error('Cast to ObjectId failed for value "abc" at path "_id" for model "Project"');
    err.name = 'CastError';
    err.path = '/Users/amareshangadi/Desktop/propz/server/models/Project.js';
    const safe = toSafeClientError(err);
    assert.strictEqual(safe.statusCode, 400);
    assert.strictEqual(safe.message, 'Invalid resource id');
    assertNoLeak(safe);
  });

  check('helper: ValidationError keeps useful client messages', () => {
    const err = {
      name: 'ValidationError',
      errors: {
        email: { message: 'Path `email` is required.' },
      },
    };
    const safe = toSafeClientError(err);
    assert.strictEqual(safe.statusCode, 400);
    assert.strictEqual(safe.message, 'Validation failed');
    assert.ok(safe.errors.includes('Path `email` is required.'));
  });

  check('helper: Firebase-like error sanitized', () => {
    const err = new Error(
      'FirebaseAppError: Failed to parse private key: Error: error:1E08010C:DECODER routines::unsupported',
    );
    const safe = toSafeClientError(err);
    assert.strictEqual(safe.statusCode, 500);
    assert.strictEqual(safe.message, GENERIC_SERVER_MESSAGE);
    assertNoLeak(safe);
  });

  check('helper: Anthropic-like error sanitized', () => {
    const err = new Error('400 {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low"}}');
    err.statusCode = 502;
    const safe = toSafeClientError(err);
    assert.strictEqual(safe.statusCode, 502);
    assert.strictEqual(safe.message, GENERIC_SERVER_MESSAGE);
    assertNoLeak(safe);
  });

  check('helper: Calendly-like error sanitized', () => {
    const err = new Error('Calendly API error (401): {"title":"Unauthenticated","message":"The access token is invalid"}');
    const safe = toSafeClientError(err);
    assert.strictEqual(safe.message, GENERIC_SERVER_MESSAGE);
    assertNoLeak(safe);
  });

  check('helper: Google API-like error sanitized', () => {
    const err = new Error('invalid_grant: Invalid JWT Signature. /Users/amareshangadi/.config/gcloud/...');
    const safe = toSafeClientError(err);
    assert.strictEqual(safe.message, GENERIC_SERVER_MESSAGE);
    assertNoLeak(safe);
  });

  check('helper: R2/S3-like error sanitized', () => {
    const err = new Error('The AWS Access Key Id you provided does not exist in our records. AKIAEXAMPLEKEY0001');
    assert.strictEqual(safeUploadFailureMessage(err), 'Upload failed');
    const safe = toSafeClientError(err);
    assert.strictEqual(safe.message, GENERIC_SERVER_MESSAGE);
    assertNoLeak(safe);
  });

  check('helper: intentional 401 preserved', () => {
    const safe = toSafeClientError({ statusCode: 401, message: 'Invalid credentials', errors: [] });
    assert.strictEqual(safe.statusCode, 401);
    assert.strictEqual(safe.message, 'Invalid credentials');
  });

  check('helper: intentional 403 preserved', () => {
    const safe = toSafeClientError({ statusCode: 403, message: 'Access denied', errors: [] });
    assert.strictEqual(safe.statusCode, 403);
    assert.strictEqual(safe.message, 'Access denied');
  });

  check('helper: intentional 404 preserved', () => {
    const safe = toSafeClientError({ statusCode: 404, message: 'Project not found', errors: [] });
    assert.strictEqual(safe.statusCode, 404);
    assert.strictEqual(safe.message, 'Project not found');
  });

  check('helper: intentional validation 400 preserved', () => {
    const safe = toSafeClientError({
      statusCode: 400,
      message: 'Validation failed',
      errors: ['Invalid phone'],
    });
    assert.strictEqual(safe.statusCode, 400);
    assert.strictEqual(safe.message, 'Validation failed');
    assert.deepStrictEqual(safe.errors, ['Invalid phone']);
  });

  check('helper: redactForLog strips bearer + mongo uri', () => {
    const out = redactForLog('Authorization: Bearer super-secret-token mongodb://user:pass@host/db');
    assert.ok(!/super-secret-token/.test(out));
    assert.ok(!/user:pass@/.test(out));
    assert.ok(/\[REDACTED\]/.test(out));
  });

  await runAsync('middleware: unexpected exception → generic 500', async () => {
    const err = new Error('ENOENT: no such file or directory, open \'/Users/amareshangadi/Desktop/secret.env\'');
    err.stack = `Error: boom\n    at Object.<anonymous> (/Users/amareshangadi/Desktop/propz/server/controllers/x.js:10:11)`;
    const { status, body } = await runThroughErrorHandler(err);
    assert.strictEqual(status, 500);
    assert.strictEqual(body.message, GENERIC_SERVER_MESSAGE);
    assert.ok(Array.isArray(body.errors));
    assert.strictEqual(body.errors.length, 0);
    assert.strictEqual(body.stack, undefined);
    assertNoLeak(body);
  });

  await runAsync('middleware: Mongo duplicate → 409 safe fields only', async () => {
    const err = new Error('E11000 duplicate key');
    err.code = 11000;
    err.keyValue = { email: 'a@b.com' };
    const { status, body } = await runThroughErrorHandler(err);
    assert.strictEqual(status, 409);
    assert.strictEqual(body.message, 'Duplicate value error');
    assert.deepStrictEqual(body.errors, ['email already exists']);
    assertNoLeak(body);
  });

  await runAsync('middleware: validation next() object preserved', async () => {
    const { status, body } = await runThroughErrorHandler({
      statusCode: 400,
      message: 'Validation failed',
      errors: ['Invalid request'],
    });
    assert.strictEqual(status, 400);
    assert.strictEqual(body.message, 'Validation failed');
    assert.deepStrictEqual(body.errors, ['Invalid request']);
  });

  await runAsync('middleware: auth next() object preserved', async () => {
    const { status, body } = await runThroughErrorHandler({
      statusCode: 401,
      message: 'Invalid credentials',
      errors: [],
    });
    assert.strictEqual(status, 401);
    assert.strictEqual(body.message, 'Invalid credentials');
  });

  await runAsync('middleware: forbidden next() object preserved', async () => {
    const { status, body } = await runThroughErrorHandler({
      statusCode: 403,
      message: 'Access denied',
      errors: [],
    });
    assert.strictEqual(status, 403);
    assert.strictEqual(body.message, 'Access denied');
  });

  await runAsync('middleware: not-found route', async () => {
    const app = express();
    app.use(notFound);
    app.use(errorHandler);
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    try {
      const port = server.address().port;
      const res = await fetch(`http://127.0.0.1:${port}/missing-route`);
      const body = await res.json();
      assert.strictEqual(res.status, 404);
      assert.strictEqual(body.message, 'Route not found');
      assertNoLeak(body);
    } finally {
      server.close();
    }
  });

  await runAsync('middleware: Anthropic provider details not returned', async () => {
    const err = new Error('Your organization\'s spending limit has been exceeded');
    err.statusCode = 502;
    const { status, body } = await runThroughErrorHandler(err);
    assert.strictEqual(status, 502);
    assert.strictEqual(body.message, GENERIC_SERVER_MESSAGE);
    assert.ok(!/spending limit/i.test(JSON.stringify(body)));
  });

  await runAsync('middleware: R2 credentials not returned', async () => {
    const err = new Error('SignatureDoesNotMatch: credential=/Users/amareshangadi/.aws/credentials');
    const { status, body } = await runThroughErrorHandler(err);
    assert.strictEqual(status, 500);
    assert.strictEqual(body.message, GENERIC_SERVER_MESSAGE);
    assertNoLeak(body);
  });

  console.log('');
  if (failed) {
    console.error(`Task 6 checks: ${passed} passed, ${failed} failed`);
    process.exit(1);
  }
  console.log(`All ${passed} Task 6 checks passed`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
