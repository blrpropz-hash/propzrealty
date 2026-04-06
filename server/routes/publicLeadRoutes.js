const express = require('express');
const { publicLeadLimiter } = require('../middleware/rateLimiters');
const { createPublicLead } = require('../controllers/leadController');

const router = express.Router();

router.post('/', publicLeadLimiter, createPublicLead);

module.exports = router;
