/**
 * Centralized rate-limit / auth-backoff configuration (env-overridable, safe defaults).
 * In-memory store is intentional for the current single-process PM2 deployment.
 */

const toPositiveInt = (raw, fallback) => {
  const n = Number.parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return n;
};

const minutes = (n) => n * 60 * 1000;

const rateLimitConfig = {
  // Authentication (IP)
  AUTH_WINDOW_MS: toPositiveInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS, minutes(15)),
  AUTH_IP_MAX: toPositiveInt(process.env.AUTH_RATE_LIMIT_IP_MAX, 5),
  ADMIN_AUTH_IP_MAX: toPositiveInt(process.env.ADMIN_AUTH_RATE_LIMIT_IP_MAX, 4),
  ADMIN_MFA_WINDOW_MS: toPositiveInt(process.env.ADMIN_MFA_RATE_LIMIT_WINDOW_MS, minutes(10)),
  ADMIN_MFA_MAX: toPositiveInt(process.env.ADMIN_MFA_RATE_LIMIT_MAX, 6),

  // Authentication (account identifier — phone/email/username)
  AUTH_ACCOUNT_WINDOW_MS: toPositiveInt(process.env.AUTH_RATE_LIMIT_ACCOUNT_WINDOW_MS, minutes(15)),
  AUTH_ACCOUNT_MAX: toPositiveInt(process.env.AUTH_RATE_LIMIT_ACCOUNT_MAX, 8),

  // Temporary login lockout after repeated failures (User.lockUntil) — NOT permanent
  AUTH_LOCKOUT_MAX_ATTEMPTS: toPositiveInt(process.env.AUTH_LOCKOUT_MAX_ATTEMPTS, 5),
  AUTH_LOCKOUT_MS: toPositiveInt(process.env.AUTH_LOCKOUT_MS, minutes(15)),

  // OTP
  OTP_REQUEST_WINDOW_MS: toPositiveInt(process.env.OTP_REQUEST_RATE_LIMIT_WINDOW_MS, minutes(10)),
  OTP_REQUEST_MAX: toPositiveInt(process.env.OTP_REQUEST_RATE_LIMIT_MAX, 5),
  OTP_VERIFY_WINDOW_MS: toPositiveInt(process.env.OTP_VERIFY_RATE_LIMIT_WINDOW_MS, minutes(10)),
  OTP_VERIFY_MAX: toPositiveInt(process.env.OTP_VERIFY_RATE_LIMIT_MAX, 10),

  // Public / marketing
  PUBLIC_WINDOW_MS: toPositiveInt(process.env.PUBLIC_RATE_LIMIT_WINDOW_MS, minutes(15)),
  LEAD_MAX: toPositiveInt(process.env.LEAD_RATE_LIMIT_MAX, 20),
  PUBLIC_LEAD_MAX: toPositiveInt(process.env.PUBLIC_LEAD_RATE_LIMIT_MAX, 18),
  SITE_VISIT_MAX: toPositiveInt(process.env.SITE_VISIT_RATE_LIMIT_MAX, 12),
  ACTIVITY_WINDOW_MS: toPositiveInt(process.env.ACTIVITY_RATE_LIMIT_WINDOW_MS, minutes(10)),
  ACTIVITY_MAX: toPositiveInt(process.env.ACTIVITY_RATE_LIMIT_MAX, 90),
  HEARTBEAT_WINDOW_MS: toPositiveInt(process.env.HEARTBEAT_RATE_LIMIT_WINDOW_MS, minutes(5)),
  HEARTBEAT_MAX: toPositiveInt(process.env.HEARTBEAT_RATE_LIMIT_MAX, 180),
  TRACK_CALL_WINDOW_MS: toPositiveInt(process.env.TRACK_CALL_RATE_LIMIT_WINDOW_MS, minutes(10)),
  TRACK_CALL_MAX: toPositiveInt(process.env.TRACK_CALL_RATE_LIMIT_MAX, 60),
  VISIT_TRACK_WINDOW_MS: toPositiveInt(process.env.VISIT_TRACK_RATE_LIMIT_WINDOW_MS, minutes(10)),
  VISIT_TRACK_MAX: toPositiveInt(process.env.VISIT_TRACK_RATE_LIMIT_MAX, 400),

  // Admin general (authenticated)
  ADMIN_WINDOW_MS: toPositiveInt(process.env.ADMIN_RATE_LIMIT_WINDOW_MS, minutes(15)),
  ADMIN_MAX: toPositiveInt(process.env.ADMIN_RATE_LIMIT_MAX, 120),

  // Uploads (complement size/MIME/magic-byte checks)
  UPLOAD_WINDOW_MS: toPositiveInt(process.env.UPLOAD_RATE_LIMIT_WINDOW_MS, minutes(15)),
  UPLOAD_MAX: toPositiveInt(process.env.UPLOAD_RATE_LIMIT_MAX, 40),

  // Expensive ops (SEO, brochure extract, CMS import, Google Doc)
  EXPENSIVE_WINDOW_MS: toPositiveInt(process.env.EXPENSIVE_RATE_LIMIT_WINDOW_MS, minutes(15)),
  EXPENSIVE_MAX: toPositiveInt(process.env.EXPENSIVE_RATE_LIMIT_MAX, 20),

  // AI / Anthropic advisor
  AI_WINDOW_MS: toPositiveInt(process.env.AI_RATE_LIMIT_WINDOW_MS, minutes(15)),
  AI_MAX: toPositiveInt(process.env.AI_RATE_LIMIT_MAX, 30),
};

module.exports = {
  rateLimitConfig,
};
