const rateLimit = require('express-rate-limit');
const { rateLimitConfig: cfg } = require('../config/rateLimitConfig');
const { getClientIp } = require('../utils/activityLogger');

const GENERIC_THROTTLE_MESSAGE = 'Too many requests. Please try again later.';

const buildHandler = (message = GENERIC_THROTTLE_MESSAGE) => (req, res, _next, options) => {
  const windowMs = Number(options?.windowMs) || 60_000;
  const retryAfterSec = Math.max(1, Math.ceil(windowMs / 1000));
  res.setHeader('Retry-After', String(retryAfterSec));
  return res.status(429).json({
    message,
    errors: [],
  });
};

const sharedOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  // Custom key generators / optional TRUST_PROXY=off in local tests — avoid hard-fail validation.
  validate: { trustProxy: false, xForwardedForHeader: false },
};

/** Prefer Express req.ip (honors trust proxy). Never prefer raw client XFF over Express. */
const ipKey = (prefix) => (req) => {
  const ip = getClientIp(req) || 'unknown';
  return `${prefix}:${String(ip).slice(0, 64)}`;
};

const normalizeAuthAccountKey = (body = {}) => {
  const phoneDigits = String(body.phone || '').replace(/\D/g, '').slice(-10);
  if (phoneDigits.length >= 10) return `phone:${phoneDigits}`;

  const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
  if (email && email.includes('@')) return `email:${email}`;

  const username = String(body.username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 32);
  if (username.length >= 3) return `user:${username}`;

  return 'unknown';
};

const authAccountKey = (req) => `auth-acct:${normalizeAuthAccountKey(req.body || {})}`;

const otpAccountKey = (req) => {
  const phoneDigits = String(req.body?.phone || '').replace(/\D/g, '').slice(-10);
  const account = phoneDigits.length >= 10 ? `phone:${phoneDigits}` : 'unknown';
  return `otp-acct:${account}`;
};

const authLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.AUTH_WINDOW_MS,
  limit: cfg.AUTH_IP_MAX,
  skipSuccessfulRequests: true,
  keyGenerator: ipKey('auth-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const adminAuthLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.AUTH_WINDOW_MS,
  limit: cfg.ADMIN_AUTH_IP_MAX,
  skipSuccessfulRequests: true,
  keyGenerator: ipKey('admin-auth-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

/** Per-account auth throttle (rotating IPs against one identifier). */
const authAccountLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.AUTH_ACCOUNT_WINDOW_MS,
  limit: cfg.AUTH_ACCOUNT_MAX,
  skipSuccessfulRequests: true,
  keyGenerator: authAccountKey,
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const adminMfaLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.ADMIN_MFA_WINDOW_MS,
  limit: cfg.ADMIN_MFA_MAX,
  skipSuccessfulRequests: true,
  keyGenerator: ipKey('admin-mfa-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const otpRequestLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.OTP_REQUEST_WINDOW_MS,
  limit: cfg.OTP_REQUEST_MAX,
  keyGenerator: ipKey('otp-req-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const otpRequestAccountLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.OTP_REQUEST_WINDOW_MS,
  limit: cfg.OTP_REQUEST_MAX,
  keyGenerator: otpAccountKey,
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const otpVerifyLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.OTP_VERIFY_WINDOW_MS,
  limit: cfg.OTP_VERIFY_MAX,
  skipSuccessfulRequests: true,
  keyGenerator: ipKey('otp-verify-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const otpVerifyAccountLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.OTP_VERIFY_WINDOW_MS,
  limit: cfg.OTP_VERIFY_MAX,
  skipSuccessfulRequests: true,
  keyGenerator: otpAccountKey,
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const leadLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.PUBLIC_WINDOW_MS,
  limit: cfg.LEAD_MAX,
  keyGenerator: ipKey('lead-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const publicLeadLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.PUBLIC_WINDOW_MS,
  limit: cfg.PUBLIC_LEAD_MAX,
  keyGenerator: ipKey('public-lead-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const adminLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.ADMIN_WINDOW_MS,
  limit: cfg.ADMIN_MAX,
  keyGenerator: ipKey('admin-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const siteVisitLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.PUBLIC_WINDOW_MS,
  limit: cfg.SITE_VISIT_MAX,
  keyGenerator: ipKey('site-visit-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const activityLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.ACTIVITY_WINDOW_MS,
  limit: cfg.ACTIVITY_MAX,
  keyGenerator: ipKey('activity-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const heartbeatLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.HEARTBEAT_WINDOW_MS,
  limit: cfg.HEARTBEAT_MAX,
  keyGenerator: ipKey('heartbeat-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const trackCallLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.TRACK_CALL_WINDOW_MS,
  limit: cfg.TRACK_CALL_MAX,
  keyGenerator: ipKey('track-call-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const visitTrackLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.VISIT_TRACK_WINDOW_MS,
  limit: cfg.VISIT_TRACK_MAX,
  keyGenerator: ipKey('visit-ip'),
  // Analytics only — never surface 429 to browsers (would look like the site is broken).
  handler: (_req, res) => res.status(204).end(),
});

const uploadLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.UPLOAD_WINDOW_MS,
  limit: cfg.UPLOAD_MAX,
  keyGenerator: ipKey('upload-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const expensiveOpLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.EXPENSIVE_WINDOW_MS,
  limit: cfg.EXPENSIVE_MAX,
  keyGenerator: ipKey('expensive-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

const aiLimiter = rateLimit({
  ...sharedOptions,
  windowMs: cfg.AI_WINDOW_MS,
  limit: cfg.AI_MAX,
  keyGenerator: ipKey('ai-ip'),
  handler: buildHandler(GENERIC_THROTTLE_MESSAGE),
});

module.exports = {
  GENERIC_THROTTLE_MESSAGE,
  normalizeAuthAccountKey,
  authLimiter,
  adminAuthLimiter,
  authAccountLimiter,
  adminMfaLimiter,
  otpRequestLimiter,
  otpRequestAccountLimiter,
  otpVerifyLimiter,
  otpVerifyAccountLimiter,
  leadLimiter,
  publicLeadLimiter,
  adminLimiter,
  siteVisitLimiter,
  activityLimiter,
  heartbeatLimiter,
  trackCallLimiter,
  visitTrackLimiter,
  uploadLimiter,
  expensiveOpLimiter,
  aiLimiter,
};
