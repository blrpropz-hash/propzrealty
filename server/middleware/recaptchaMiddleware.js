const { getClientIp, isRecaptchaEnabled, verifyRecaptchaToken } = require('../utils/recaptcha');

const getTokenFromRequest = (req) => {
  const headerToken = String(req.headers['x-recaptcha-token'] || '').trim();
  if (headerToken) return headerToken;
  return String(req.body?.recaptchaToken || req.body?.captchaToken || '').trim();
};

const requireRecaptcha = (expectedAction) => async (req, res, next) => {
  try {
    if (!isRecaptchaEnabled()) return next();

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
