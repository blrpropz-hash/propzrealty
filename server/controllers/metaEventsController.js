const { sendMetaCapiEvent } = require('../services/metaCapiService');
const { clampString, sanitizeMetaPayloadObject, PUBLIC_LEAD_LIMITS } = require('../utils/inputValidation');

const STANDARD_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'Search',
  'Lead',
  'Contact',
  'Schedule',
  'CompleteRegistration',
]);

const CUSTOM_EVENTS = new Set([
  'HighIntentFloorPlanView',
  'BrochureDownload',
  'PageEngagement',
  'UserInterest',
]);

const isAllowedEvent = (eventName) =>
  STANDARD_EVENTS.has(eventName) || CUSTOM_EVENTS.has(eventName);

const relayMetaEvent = async (req, res, next) => {
  try {
    const eventName = String(req.body.event_name || '').trim();
    const eventId = clampString(req.body.event_id, PUBLIC_LEAD_LIMITS.metaEventId);

    if (!eventName || !isAllowedEvent(eventName)) {
      return res.status(400).json({ message: 'Invalid or missing event_name' });
    }
    if (!eventId) {
      return res.status(400).json({ message: 'Invalid or missing event_id' });
    }

    const eventSourceUrl = clampString(
      req.body.event_source_url || req.get('referer') || '',
      PUBLIC_LEAD_LIMITS.eventSourceUrl,
    );
    const customData = sanitizeMetaPayloadObject(req.body.custom_data);
    const userData = sanitizeMetaPayloadObject(req.body.user_data, { maxKeys: 12, maxStringLen: 120 });

    const clientIp =
      String(req.headers['x-forwarded-for'] || '')
        .split(',')[0]
        .trim() || req.socket?.remoteAddress || '';

    const result = await sendMetaCapiEvent({
      eventName,
      eventId,
      eventSourceUrl,
      customData,
      userData,
      fbp: String(req.body.fbp || '').trim(),
      fbc: String(req.body.fbc || '').trim(),
      clientIpAddress: clientIp,
      clientUserAgent: String(req.get('user-agent') || ''),
    });

    if (result.skipped) {
      return res.status(202).json({ message: 'CAPI not configured', skipped: true });
    }

    if (!result.ok) {
      // Provider error details are logged in metaCapiService — never return them to clients.
      return res.status(502).json({ message: 'Meta CAPI failed' });
    }

    return res.status(200).json({
      message: 'Event relayed',
      eventsReceived: result.eventsReceived,
      fbtrace_id: result.fbtrace_id,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { relayMetaEvent };
