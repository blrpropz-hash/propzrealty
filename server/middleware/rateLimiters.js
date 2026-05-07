const rateLimit = require('express-rate-limit');

const buildHandler = (message) => (_req, res) => {
  return res.status(429).json({
    message,
    errors: [],
  });
};

const sharedOptions = {
  standardHeaders: true,
  legacyHeaders: false,
};

const authLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  handler: buildHandler('Too many authentication attempts. Please try again later.'),
});

const adminAuthLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 4,
  skipSuccessfulRequests: true,
  handler: buildHandler('Too many admin authentication attempts. Please try again later.'),
});

const adminMfaLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 10 * 60 * 1000,
  limit: 6,
  skipSuccessfulRequests: true,
  handler: buildHandler('Too many MFA attempts. Please wait and try again.'),
});

const otpRequestLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 10 * 60 * 1000,
  limit: 5,
  handler: buildHandler('Too many OTP requests. Please try again later.'),
});

const otpVerifyLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 10 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  handler: buildHandler('Too many OTP verification attempts. Please try again later.'),
});

const leadLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 20,
  handler: buildHandler('Too many lead submissions. Please try again later.'),
});

/** Anonymous marketing/chatbot lead capture (stricter than OTP-backed /api/leads). */
const publicLeadLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 18,
  handler: buildHandler('Too many lead submissions. Please try again later.'),
});

const adminLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 120,
  handler: buildHandler('Too many admin API requests. Please try again shortly.'),
});

const siteVisitLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 12,
  handler: buildHandler('Too many site visit booking attempts. Please try again later.'),
});

const activityLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 10 * 60 * 1000,
  limit: 90,
  handler: buildHandler('Too many activity tracking requests. Please try again shortly.'),
});

const heartbeatLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 5 * 60 * 1000,
  limit: 180,
  handler: buildHandler('Too many heartbeat requests. Please try again shortly.'),
});

const trackCallLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 10 * 60 * 1000,
  limit: 60,
  handler: buildHandler('Too many tracking requests. Please try again later.'),
});

module.exports = {
  authLimiter,
  adminAuthLimiter,
  adminMfaLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  leadLimiter,
  publicLeadLimiter,
  adminLimiter,
  siteVisitLimiter,
  activityLimiter,
  heartbeatLimiter,
  trackCallLimiter,
};
