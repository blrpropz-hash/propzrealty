const express = require('express');
const { recordPageVisit } = require('../controllers/visitorController');
const { visitTrackLimiter } = require('../middleware/rateLimiters');
const { verifyTokenOptional } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/track-visit', visitTrackLimiter, verifyTokenOptional, recordPageVisit);

module.exports = router;
