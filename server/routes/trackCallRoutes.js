const express = require('express');
const { recordTrackCall } = require('../controllers/callTrackController');

const router = express.Router();

/**
 * Public analytics: "Call Now" clicks from static pages or the main site.
 * Body JSON: { project, time, pageUrl, userAgent }
 */
router.post('/track-call', recordTrackCall);

module.exports = router;
