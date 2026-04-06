#!/usr/bin/env node
/**
 * Quick smoke test against a running API (default http://127.0.0.1:PORT).
 * Run: cd server && node scripts/smokeApi.js
 * Requires: server started, MongoDB reachable, Lead model fix deployed.
 */
require('../config/loadEnv');
const http = require('http');

const PORT = parseInt(String(process.env.PORT || '5000'), 10);
const host = '127.0.0.1';

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: host,
      port: PORT,
      path,
      method,
      headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {},
    };
    const req = http.request(opts, (res) => {
      let raw = '';
      res.on('data', (c) => {
        raw += c;
      });
      res.on('end', () => {
        resolve({ status: res.statusCode, body: raw });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function main() {
  const h = await request('GET', '/api/health');
  if (h.status !== 200) {
    console.error('FAIL GET /api/health', h.status, h.body);
    process.exit(1);
  }

  const s = await request('GET', '/api/status');
  if (s.status !== 200) {
    console.error('FAIL GET /api/status', s.status, s.body);
    process.exit(1);
  }

  const phone = `9${Date.now().toString().slice(-9)}`;
  const lead = await request('POST', '/api/public/leads', {
    name: 'Smoke API',
    phone,
    source: 'Form',
  });
  if (lead.status !== 201) {
    console.error('FAIL POST /api/public/leads', lead.status, lead.body);
    console.error('→ Restart the API after pulling latest code (Lead pre-save hook fix).');
    process.exit(1);
  }

  console.log('OK smoke: /api/health, /api/status, POST /api/public/leads');
}

main().catch((err) => {
  console.error('FAIL', err.message);
  process.exit(1);
});
