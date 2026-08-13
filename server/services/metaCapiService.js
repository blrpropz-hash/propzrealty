const crypto = require('crypto');

const GRAPH_VERSION = 'v21.0';

const getPixelId = () => String(process.env.META_PIXEL_ID || '1146577937590281').trim();

const getAccessToken = () => String(process.env.META_CAPI_ACCESS_TOKEN || '').trim();

const getTestEventCode = () => String(process.env.META_TEST_EVENT_CODE || '').trim();

const normalizePhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('91') && digits.length >= 12) return digits;
  return digits;
};

const sha256 = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return undefined;
  return crypto.createHash('sha256').update(normalized).digest('hex');
};

const buildUserData = (raw = {}) => {
  const phone = normalizePhone(raw.phone);
  const email = String(raw.email || '').trim().toLowerCase();
  const firstName = String(raw.firstName || raw.first_name || '').trim().toLowerCase();
  const lastName = String(raw.lastName || raw.last_name || '').trim().toLowerCase();

  const userData = {};
  const hashedPhone = sha256(phone);
  const hashedEmail = sha256(email);
  const hashedFn = sha256(firstName);
  const hashedLn = sha256(lastName);

  if (hashedPhone) userData.ph = [hashedPhone];
  if (hashedEmail) userData.em = [hashedEmail];
  if (hashedFn) userData.fn = [hashedFn];
  if (hashedLn) userData.ln = [hashedLn];

  if (raw.clientIpAddress) userData.client_ip_address = raw.clientIpAddress;
  if (raw.clientUserAgent) userData.client_user_agent = raw.clientUserAgent;
  if (raw.fbp) userData.fbp = raw.fbp;
  if (raw.fbc) userData.fbc = raw.fbc;

  return userData;
};

const stripUndefined = (obj) => {
  const out = {};
  Object.entries(obj || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') out[k] = v;
  });
  return out;
};

/**
 * Send event to Meta Conversions API.
 * @returns {{ ok: boolean, skipped?: boolean, eventsReceived?: number, error?: string }}
 */
const sendMetaCapiEvent = async ({
  eventName,
  eventId,
  eventTime,
  eventSourceUrl,
  actionSource = 'website',
  customData = {},
  userData = {},
  fbp,
  fbc,
  clientIpAddress,
  clientUserAgent,
}) => {
  const accessToken = getAccessToken();
  if (!accessToken) {
    return { ok: false, skipped: true, error: 'META_CAPI_ACCESS_TOKEN not configured' };
  }

  const pixelId = getPixelId();
  const eventTimeSec = eventTime || Math.floor(Date.now() / 1000);

  const payload = {
    data: [
      stripUndefined({
        event_name: eventName,
        event_time: eventTimeSec,
        event_id: eventId,
        event_source_url: eventSourceUrl,
        action_source: actionSource,
        user_data: buildUserData({
          ...userData,
          fbp,
          fbc,
          clientIpAddress,
          clientUserAgent,
        }),
        custom_data: stripUndefined(customData),
      }),
    ],
  };

  const testCode = getTestEventCode();
  if (testCode) payload.test_event_code = testCode;

  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(accessToken)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errMsg =
        json?.error?.message || json?.error?.error_user_msg || `Meta CAPI HTTP ${res.status}`;
      console.error('[meta-capi]', eventName, eventId, errMsg);
      return { ok: false, error: errMsg, raw: json };
    }

    return {
      ok: true,
      eventsReceived: json?.events_received,
      fbtrace_id: json?.fbtrace_id,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[meta-capi]', eventName, eventId, message);
    return { ok: false, error: message };
  } finally {
    clearTimeout(timeout);
  }
};

/** Build custom_data from a Lead document */
const leadToMetaCustomData = (lead, extra = {}) => {
  const projectInterested = String(lead.projectInterested || '').trim();
  return stripUndefined({
    lead_source: lead.source,
    locality: lead.location,
    budget: lead.budget,
    bhk: lead.configuration,
    project_interested: projectInterested,
    content_name: projectInterested,
    contact_method: extra.contactMethod,
    ...extra,
  });
};

module.exports = {
  sendMetaCapiEvent,
  leadToMetaCustomData,
  buildUserData,
  normalizePhone,
};
