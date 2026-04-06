const crypto = require('crypto');

// Simple in-memory OTP store for development.
// Twilio integration can replace `generateOtp` + `sendOtp` later.
const store = new Map(); // sessionId -> { phone, otp, expiresAt, attemptsLeft }

const now = () => Date.now();

const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));

const createSession = (phone, ttlMs = 5 * 60 * 1000, maxAttempts = 5) => {
  const sessionId = crypto.randomUUID();
  const otp = generateOtp();
  const expiresAt = now() + ttlMs;
  store.set(sessionId, { phone, otp, expiresAt, attemptsLeft: maxAttempts });
  return { sessionId, otp, expiresAt };
};

const verifySession = (sessionId, otp) => {
  const entry = store.get(sessionId);
  if (!entry) return { ok: false, reason: 'invalid_session' };
  if (entry.expiresAt < now()) {
    store.delete(sessionId);
    return { ok: false, reason: 'expired' };
  }
  if (String(entry.otp) !== String(otp)) {
    entry.attemptsLeft -= 1;

    if (entry.attemptsLeft <= 0) {
      store.delete(sessionId);
      return { ok: false, reason: 'too_many_attempts' };
    }

    store.set(sessionId, entry);
    return { ok: false, reason: 'invalid_otp', attemptsLeft: entry.attemptsLeft };
  }
  store.delete(sessionId);
  return { ok: true, phone: entry.phone };
};

module.exports = {
  createSession,
  verifySession,
};

