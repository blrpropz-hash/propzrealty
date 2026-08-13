const express = require('express');
const { publicLeadLimiter } = require('../middleware/rateLimiters');
const { createPublicLead } = require('../controllers/leadController');
const { requireRecaptcha } = require('../middleware/recaptchaMiddleware');
const { verifyTokenOptional } = require('../middleware/authMiddleware');
const { requirePublicDataConsent } = require('../middleware/dataConsentMiddleware');

const router = express.Router();

router.post(
  '/',
  publicLeadLimiter,
  verifyTokenOptional,
  requireRecaptcha('public_lead'),
  requirePublicDataConsent,
  createPublicLead,
);

module.exports = router;
