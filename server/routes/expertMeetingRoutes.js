const express = require('express');
const { createExpertMeeting } = require('../controllers/expertMeetingController');
const { publicLeadLimiter } = require('../middleware/rateLimiters');
const { verifyTokenOptional } = require('../middleware/authMiddleware');
const { requireRecaptcha } = require('../middleware/recaptchaMiddleware');

const router = express.Router();

router.post('/', publicLeadLimiter, verifyTokenOptional, requireRecaptcha('expert_meeting'), createExpertMeeting);

module.exports = router;
