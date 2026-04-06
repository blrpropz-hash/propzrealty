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
  limit: 10,
  skipSuccessfulRequests: true,
  handler: buildHandler('Too many authentication attempts. Please try again later.'),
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
  limit: 25,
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

module.exports = {
  authLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  leadLimiter,
  publicLeadLimiter,
  adminLimiter,
  siteVisitLimiter,
  activityLimiter,
};
