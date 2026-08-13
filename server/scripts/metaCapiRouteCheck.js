/**
 * Meta CAPI route checks — confirm /api/meta/events has no generic rate limiter
 * while validation remains, and other routes keep publicLeadLimiter.
 */
const assert = require('assert');
const http = require('http');
const express = require('express');
const metaEventsRoutes = require('../routes/metaEventsRoutes');
const publicLeadRoutes = require('../routes/publicLeadRoutes');
const expertMeetingRoutes = require('../routes/expertMeetingRoutes');
const { publicLeadLimiter } = require('../middleware/rateLimiters');
const { relayMetaEvent } = require('../controllers/metaEventsController');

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

const routeHandles = (router) =>
  router.stack
    .filter((layer) => layer.route)
    .flatMap((layer) => layer.route.stack.map((l) => l.handle));

const mockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

check('meta route: no publicLeadLimiter / rate-limit middleware on POST /events', () => {
  const handles = routeHandles(metaEventsRoutes);
  assert.ok(handles.includes(relayMetaEvent), 'relayMetaEvent must be mounted');
  assert.ok(!handles.includes(publicLeadLimiter), 'publicLeadLimiter must not be on Meta route');
  // Only the controller handler should remain (plus any wrappers) — no rate-limit fn.
  const rateLimitLike = handles.filter(
    (fn) => fn === publicLeadLimiter || (fn && fn.name && /rateLimit|Limiter/i.test(fn.name))
  );
  assert.strictEqual(rateLimitLike.length, 0, 'no rate-limit middleware on Meta CAPI route');
});

check('public leads: publicLeadLimiter still attached', () => {
  const handles = routeHandles(publicLeadRoutes);
  assert.ok(handles.includes(publicLeadLimiter), 'publicLeadLimiter must remain on /api/public/leads');
});

check('expert meetings: publicLeadLimiter still attached', () => {
  const handles = routeHandles(expertMeetingRoutes);
  assert.ok(handles.includes(publicLeadLimiter), 'publicLeadLimiter must remain on expert-meetings');
});

(async () => {
  await runAsync('meta validation: invalid event_name rejected', async () => {
    const req = {
      body: { event_name: 'NotARealEvent', event_id: 'evt_1' },
      headers: {},
      get: () => '',
      socket: { remoteAddress: '127.0.0.1' },
    };
    const res = mockRes();
    await relayMetaEvent(req, res, (err) => {
      throw err || new Error('unexpected next');
    });
    assert.strictEqual(res.statusCode, 400);
    assert.match(String(res.body?.message || ''), /Invalid or missing event_name/i);
  });

  await runAsync('meta validation: missing event_id rejected', async () => {
    const req = {
      body: { event_name: 'Lead', event_id: '' },
      headers: {},
      get: () => '',
      socket: { remoteAddress: '127.0.0.1' },
    };
    const res = mockRes();
    await relayMetaEvent(req, res, (err) => {
      throw err || new Error('unexpected next');
    });
    assert.strictEqual(res.statusCode, 400);
    assert.match(String(res.body?.message || ''), /event_id/i);
  });

  await runAsync('meta validation: oversized/non-object custom_data sanitized path still succeeds validation', async () => {
    const req = {
      body: {
        event_name: 'PageView',
        event_id: 'evt_sanitize_1',
        custom_data: 'not-an-object',
        user_data: { phone: '9876543210', ignoreNest: { a: 1 } },
      },
      headers: {},
      get: () => 'Mozilla/5.0',
      socket: { remoteAddress: '127.0.0.1' },
    };
    const res = mockRes();
    await relayMetaEvent(req, res, (err) => {
      throw err || new Error('unexpected next');
    });
    // Without META_CAPI_ACCESS_TOKEN → 202 skipped; with token → 200/502. Never 429 from app limiter.
    assert.ok([200, 202, 502].includes(res.statusCode), `unexpected status ${res.statusCode}`);
    assert.notStrictEqual(res.statusCode, 429);
  });

  await runAsync('meta route HTTP: many rapid requests are not app-rate-limited (no 429 from limiter)', async () => {
    const app = express();
    app.use(express.json({ limit: '10mb' }));
    app.use('/api/meta', metaEventsRoutes);
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
      const port = server.address().port;
      const statuses = [];
      for (let i = 0; i < 25; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const res = await fetch(`http://127.0.0.1:${port}/api/meta/events`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            event_name: 'PageView',
            event_id: `burst_${i}_${Date.now()}`,
          }),
        });
        statuses.push(res.status);
      }
      assert.ok(statuses.every((s) => s !== 429), `got unexpected 429: ${statuses.join(',')}`);
      assert.ok(
        statuses.every((s) => [200, 202, 502].includes(s)),
        `unexpected statuses: ${[...new Set(statuses)].join(',')}`
      );
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  console.log('');
  if (failed) {
    console.error(`Meta CAPI route checks: ${passed} passed, ${failed} failed`);
    process.exit(1);
  }
  console.log(`All ${passed} Meta CAPI route checks passed`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
