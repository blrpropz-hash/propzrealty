const { isDataConsentProvided } = require('../utils/inputValidation');

/** Require DPDP consent on public forms unless the visitor has an authenticated session. */
const requirePublicDataConsent = (req, res, next) => {
  if (req.user) return next();
  if (!isDataConsentProvided(req.body)) {
    return res.status(400).json({
      message: 'You must accept the privacy notice to continue',
      errors: ['Data processing consent is required'],
    });
  }
  return next();
};

module.exports = {
  requirePublicDataConsent,
};
