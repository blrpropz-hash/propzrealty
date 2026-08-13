const { isProduction } = require('../config/env');
const { getClientIp, isRecaptchaEnabled, verifyRecaptchaToken } = require('../utils/recaptcha');

const getTokenFromRequest = (req) => {
  const headerToken = String(req.headers['x-recaptcha-token'] || '').trim();
  if (headerToken) return headerToken;
  return String(req.body?.recaptchaToken || req.body?.captchaToken || '').trim();
};

const requireRecaptcha = (expectedAction) => async (req, res, next) => {
  try {
    if (!isRecaptchaEnabled()) {
      // Production: fail closed — never silently skip bot checks on auth/lead surfaces.
      if (isProduction) {
        console.error(
          `[recaptcha] RECAPTCHA_SECRET_KEY missing in production — blocking "${expectedAction}"`,
        );
        return res.status(503).json({
          message: 'Security verification is not configured. Please try again later.',
        });
      }
      // Development / non-production: allow local flows without keys.
      return next();
    }

    const token = getTokenFromRequest(req);
    if (!token) {
      return res.status(400).json({ message: 'Security verification token is required' });
    }

    const verification = await verifyRecaptchaToken({
      token,
      ip: getClientIp(req),
      expectedAction,
    });

    if (!verification.ok) {
      return res.status(401).json({ message: verification.message || 'Security verification failed' });
    }

    return next();
  } catch (_error) {
    return res.status(503).json({ message: 'Security verification unavailable. Please try again.' });
  }
};

module.exports = {
  requireRecaptcha,
};
