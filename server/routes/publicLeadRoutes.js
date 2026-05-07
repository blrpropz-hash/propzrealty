const express = require('express');
const { publicLeadLimiter } = require('../middleware/rateLimiters');
const { createPublicLead } = require('../controllers/leadController');
const { requireRecaptcha } = require('../middleware/recaptchaMiddleware');

const router = express.Router();

router.post('/', publicLeadLimiter, requireRecaptcha('public_lead'), createPublicLead);

module.exports = router;
