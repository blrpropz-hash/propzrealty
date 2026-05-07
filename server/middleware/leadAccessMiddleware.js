const jwt = require('jsonwebtoken');
const { getJwtFromRequest } = require('../lib/authCookie');

const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '').slice(-10);

const verifyLeadAccess = (req, res, next) => {
  try {
    if (String(process.env.BYPASS_OTP || '').trim().toLowerCase() === 'true') {
      return next();
    }

    const sessionJwt = getJwtFromRequest(req);
    if (sessionJwt) {
      jwt.verify(sessionJwt, process.env.JWT_SECRET, { algorithms: ['HS256'] });
      return next();
    }

    const otpProofToken = String(req.headers['x-otp-proof'] || '').trim();
    if (!otpProofToken) {
      return res.status(401).json({
        message: 'OTP verification required before lead submission',
      });
    }

    const decoded = jwt.verify(otpProofToken, process.env.JWT_SECRET, { algorithms: ['HS256'] });

    if (!decoded || decoded.purpose !== 'lead-create' || !decoded.phone) {
      return res.status(401).json({
        message: 'Invalid OTP verification token',
      });
    }

    const requestPhone = normalizePhone(req.body?.phone);
    const verifiedPhone = normalizePhone(decoded.phone);

    if (!requestPhone || requestPhone !== verifiedPhone) {
      return res.status(400).json({
        message: 'Lead phone must match verified OTP phone',
      });
    }

    req.verifiedLeadPhone = verifiedPhone;
    return next();
  } catch (_error) {
    return res.status(401).json({
      message: 'Invalid or expired OTP verification token',
    });
  }
};

module.exports = {
  verifyLeadAccess,
};
