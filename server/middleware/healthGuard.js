const { isProduction } = require('../config/env');

/** Block detailed diagnostics on public production API (basic /api/health stays available). */
const blockDetailedHealthInProduction = (req, res, next) => {
  if (isProduction) {
    return res.status(404).json({ message: 'Not found' });
  }
  return next();
};

module.exports = {
  blockDetailedHealthInProduction,
};
