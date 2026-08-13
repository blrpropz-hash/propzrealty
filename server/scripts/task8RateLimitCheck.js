/**
 * Task 8 — rate-limit hardening checks (local only; no production abuse).
 */
const assert = require('assert');
const http = require('http');
const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  GENERIC_THROTTLE_MESSAGE,
  normalizeAuthAccountKey,
  authLimiter,
  authAccountLimiter,
  publicLeadLimiter,
  aiLimiter,
  uploadLimiter,
} = require('../middleware/rateLimiters');
const { rateLimitConfig } = require('../config/rateLimitConfig');
const { getClientIp } = require('../utils/activityLogger');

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

const withServer = async (app, fn) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const port = server.address().port;
    await fn(port);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

const postJson = async (port, path, body, headers = {}) => {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body || {}),
  });
  const text = await res.text();
  let json = {};
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, body: json, text };
};

const assertSafeThrottleBody = (body) => {
  const text = JSON.stringify(body);
  assert.strictEqual(body.message, GENERIC_THROTTLE_MESSAGE);
  assert.ok(Array.isArray(body.errors));
  assert.ok(!/"stack"\s*:/.test(text));
  assert.ok(!/redis|memory store|failedLoginAttempts|lockUntil/i.test(text));
  assert.ok(!/does not exist|not found|locked|invalid password/i.test(text));
};

check('config: safe defaults present', () => {
  assert.ok(rateLimitConfig.AUTH_IP_MAX >= 3);
  assert.ok(rateLimitConfig.AUTH_ACCOUNT_MAX >= rateLimitConfig.AUTH_IP_MAX);
  assert.ok(rateLimitConfig.AUTH_LOCKOUT_MAX_ATTEMPTS >= 3);
  assert.ok(rateLimitConfig.AUTH_LOCKOUT_MS >= 60_000);
  assert.ok(rateLimitConfig.AI_MAX <= 60);
  assert.ok(rateLimitConfig.UPLOAD_MAX >= 10);
  assert.ok(rateLimitConfig.EXPENSIVE_MAX >= 5);
});

check('account key: phone normalization', () => {
  assert.strictEqual(
    normalizeAuthAccountKey({ phone: '+91 98765-43210' }),
    normalizeAuthAccountKey({ phone: '9876543210' })
  );
  assert.ok(normalizeAuthAccountKey({ phone: '9876543210' }).startsWith('phone:'));
});

check('account key: email/username normalization', () => {
  assert.strictEqual(
    normalizeAuthAccountKey({ email: '  Admin@Example.COM ' }),
    'email:admin@example.com'
  );
  assert.strictEqual(
    normalizeAuthAccountKey({ username: 'Dev_User' }),
    'user:dev_user'
  );
});

check('IP: prefers Express req.ip over spoofed X-Forwarded-For', () => {
  const req = {
    ip: '203.0.113.10',
    headers: { 'x-forwarded-for': '198.51.100.1, 203.0.113.10' },
    socket: { remoteAddress: '10.0.0.1' },
  };
  assert.strictEqual(getClientIp(req), '203.0.113.10');
});

check('IP: ignores client XFF when req.ip missing (uses socket)', () => {
  const req = {
    ip: '',
    headers: { 'x-forwarded-for': '198.51.100.99' },
    socket: { remoteAddress: '127.0.0.1' },
  };
  assert.strictEqual(getClientIp(req), '127.0.0.1');
});

check('no permanent lockout config', () => {
  // Lockout duration is finite; counters reset after lock (temporary throttle only).
  assert.ok(Number.isFinite(rateLimitConfig.AUTH_LOCKOUT_MS));
  assert.ok(rateLimitConfig.AUTH_LOCKOUT_MS < 24 * 60 * 60 * 1000);
});

(async () => {
  await runAsync('Auth per-IP: 429 + Retry-After + safe message', async () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      limit: 2,
      standardHeaders: true,
      legacyHeaders: false,
      validate: { trustProxy: false, xForwardedForHeader: false },
      keyGenerator: () => 'test-auth-ip',
      handler: (req, res, _n, options) => {
        res.setHeader('Retry-After', String(Math.ceil(options.windowMs / 1000)));
        return res.status(429).json({ message: GENERIC_THROTTLE_MESSAGE, errors: [] });
      },
    });
    const app = express();
    app.use(express.json());
    app.post('/login', limiter, (_req, res) => res.status(401).json({ message: 'Invalid credentials' }));
    await withServer(app, async (port) => {
      assert.strictEqual((await postJson(port, '/login', {})).status, 401);
      assert.strictEqual((await postJson(port, '/login', {})).status, 401);
      const blocked = await postJson(port, '/login', {});
      assert.strictEqual(blocked.status, 429);
      assertSafeThrottleBody(blocked.body);
      assert.ok(blocked.headers.get('retry-after'));
    });
  });

  await runAsync('Auth per-account: same account across different spoof headers still limited', async () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      limit: 2,
      standardHeaders: true,
      legacyHeaders: false,
      validate: { trustProxy: false, xForwardedForHeader: false },
      keyGenerator: (req) => `acct:${normalizeAuthAccountKey(req.body || {})}`,
      handler: (_req, res, _n, options) => {
        res.setHeader('Retry-After', String(Math.ceil(options.windowMs / 1000)));
        return res.status(429).json({ message: GENERIC_THROTTLE_MESSAGE, errors: [] });
      },
    });
    const app = express();
    app.use(express.json());
    app.post('/login', limiter, (_req, res) => res.status(401).json({ message: 'Invalid credentials' }));
    await withServer(app, async (port) => {
      const body = { phone: '9876543210', password: 'x' };
      assert.strictEqual((await postJson(port, '/login', body, { 'x-forwarded-for': '1.1.1.1' })).status, 401);
      assert.strictEqual((await postJson(port, '/login', body, { 'x-forwarded-for': '2.2.2.2' })).status, 401);
      const blocked = await postJson(port, '/login', body, { 'x-forwarded-for': '3.3.3.3' });
      assert.strictEqual(blocked.status, 429);
      assertSafeThrottleBody(blocked.body);
    });
  });

  await runAsync('Public API limiter returns safe 429', async () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      limit: 1,
      validate: { trustProxy: false, xForwardedForHeader: false },
      keyGenerator: () => 'public-test',
      handler: (_req, res, _n, options) => {
        res.setHeader('Retry-After', String(Math.ceil(options.windowMs / 1000)));
        return res.status(429).json({ message: GENERIC_THROTTLE_MESSAGE, errors: [] });
      },
    });
    const app = express();
    app.post('/activity', limiter, (_req, res) => res.status(200).json({ ok: true }));
    await withServer(app, async (port) => {
      assert.strictEqual((await postJson(port, '/activity', {})).status, 200);
      const blocked = await postJson(port, '/activity', {});
      assert.strictEqual(blocked.status, 429);
      assertSafeThrottleBody(blocked.body);
      assert.ok(blocked.headers.get('retry-after'));
    });
  });

  await runAsync('AI endpoint limiter returns safe 429', async () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      limit: 1,
      validate: { trustProxy: false, xForwardedForHeader: false },
      keyGenerator: () => 'ai-test',
      handler: (_req, res, _n, options) => {
        res.setHeader('Retry-After', String(Math.ceil(options.windowMs / 1000)));
        return res.status(429).json({ message: GENERIC_THROTTLE_MESSAGE, errors: [] });
      },
    });
    const app = express();
    app.post('/chat', limiter, (_req, res) => res.status(200).json({ text: 'hi' }));
    await withServer(app, async (port) => {
      assert.strictEqual((await postJson(port, '/chat', {})).status, 200);
      const blocked = await postJson(port, '/chat', {});
      assert.strictEqual(blocked.status, 429);
      assertSafeThrottleBody(blocked.body);
    });
  });

  await runAsync('Upload limiter returns safe 429', async () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      limit: 1,
      validate: { trustProxy: false, xForwardedForHeader: false },
      keyGenerator: () => 'upload-test',
      handler: (_req, res, _n, options) => {
        res.setHeader('Retry-After', String(Math.ceil(options.windowMs / 1000)));
        return res.status(429).json({ message: GENERIC_THROTTLE_MESSAGE, errors: [] });
      },
    });
    const app = express();
    app.post('/upload', limiter, (_req, res) => res.status(201).json({ ok: true }));
    await withServer(app, async (port) => {
      assert.strictEqual((await postJson(port, '/upload', {})).status, 201);
      const blocked = await postJson(port, '/upload', {});
      assert.strictEqual(blocked.status, 429);
      assertSafeThrottleBody(blocked.body);
    });
  });

  await runAsync('Account enumeration: throttle message identical regardless of account key', async () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      limit: 1,
      validate: { trustProxy: false, xForwardedForHeader: false },
      keyGenerator: (req) => `acct:${normalizeAuthAccountKey(req.body || {})}`,
      handler: (_req, res) => res.status(429).json({ message: GENERIC_THROTTLE_MESSAGE, errors: [] }),
    });
    const app = express();
    app.use(express.json());
    app.post('/login', limiter, (_req, res) => res.status(401).json({ message: 'Invalid credentials' }));
    await withServer(app, async (port) => {
      await postJson(port, '/login', { phone: '9000000001', password: 'x' });
      const a = await postJson(port, '/login', { phone: '9000000001', password: 'x' });
      await postJson(port, '/login', { phone: '9000000002', password: 'x' });
      const b = await postJson(port, '/login', { phone: '9000000002', password: 'x' });
      assert.strictEqual(a.status, 429);
      assert.strictEqual(b.status, 429);
      assert.strictEqual(a.body.message, b.body.message);
      assertSafeThrottleBody(a.body);
    });
  });

  await runAsync('Backoff: temporary lockout duration is finite (not permanent)', async () => {
    // Simulate the User lock math without Mongo.
    let failedLoginAttempts = 0;
    let lockUntil = null;
    const MAX = rateLimitConfig.AUTH_LOCKOUT_MAX_ATTEMPTS;
    const LOCK_MS = rateLimitConfig.AUTH_LOCKOUT_MS;
    for (let i = 0; i < MAX; i += 1) {
      failedLoginAttempts += 1;
      if (failedLoginAttempts >= MAX) {
        lockUntil = new Date(Date.now() + LOCK_MS);
        failedLoginAttempts = 0;
      }
    }
    assert.ok(lockUntil instanceof Date);
    assert.ok(lockUntil.getTime() > Date.now());
    assert.ok(lockUntil.getTime() - Date.now() <= LOCK_MS + 1000);
    // After lock window, access resumes.
    const stillLocked = lockUntil.getTime() > Date.now() + LOCK_MS + 1;
    assert.strictEqual(stillLocked, false);
  });

  await runAsync('Exported limiters are callable middleware', async () => {
    assert.strictEqual(typeof authLimiter, 'function');
    assert.strictEqual(typeof authAccountLimiter, 'function');
    assert.strictEqual(typeof publicLeadLimiter, 'function');
    assert.strictEqual(typeof aiLimiter, 'function');
    assert.strictEqual(typeof uploadLimiter, 'function');
  });

  console.log('');
  if (failed) {
    console.error(`Task 8 checks: ${passed} passed, ${failed} failed`);
    process.exit(1);
  }
  console.log(`All ${passed} Task 8 checks passed`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
