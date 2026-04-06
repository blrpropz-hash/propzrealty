const express = require('express');
const { createLead } = require('../controllers/leadController');
const { leadLimiter } = require('../middleware/rateLimiters');
const { verifyLeadAccess } = require('../middleware/leadAccessMiddleware');

const router = express.Router();

router.post('/', leadLimiter, verifyLeadAccess, createLead);

module.exports = router;