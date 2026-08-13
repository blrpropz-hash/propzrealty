const express = require('express');
const { relayMetaEvent } = require('../controllers/metaEventsController');

const router = express.Router();

// No generic app rate limiter — Meta CAPI is high-volume server-side/browser relay traffic.
// Abuse controls remain in the controller: event allowlist, required event_id,
// string/object size clamps, and server-held META_CAPI_ACCESS_TOKEN.
router.post('/events', relayMetaEvent);

module.exports = router;
