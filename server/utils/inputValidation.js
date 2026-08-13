const EMAIL_RE = /^\S+@\S+\.\S+$/;

const PUBLIC_LEAD_LIMITS = {
  name: 120,
  email: 254,
  note: 2000,
  location: 120,
  budget: 80,
  configuration: 80,
  projectInterested: 200,
  preferredVisitDate: 32,
  preferredVisitTime: 32,
  userId: 64,
  selectedProjectItem: 120,
  metaEventId: 128,
  eventSourceUrl: 500,
  leadSource: 120,
  pageUrl: 500,
  pageType: 64,
  projectId: 120,
  projectName: 200,
  deviceType: 32,
};

const clampString = (value, maxLength = 200) => String(value || '').trim().slice(0, maxLength);

const isValidEmail = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return true;
  return normalized.length <= PUBLIC_LEAD_LIMITS.email && EMAIL_RE.test(normalized);
};

const sanitizeMetaPayloadObject = (value, { maxKeys = 24, maxStringLen = 200 } = {}) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  const entries = Object.entries(value).slice(0, maxKeys);
  for (const [key, raw] of entries) {
    const safeKey = clampString(key, 64);
    if (!safeKey) continue;
    if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
      out[safeKey] = typeof raw === 'string' ? clampString(raw, maxStringLen) : raw;
    }
  }
  return out;
};

const isDataConsentProvided = (body) =>
  body?.dataConsent === true || body?.dataConsent === 'true';

module.exports = {
  PUBLIC_LEAD_LIMITS,
  clampString,
  isValidEmail,
  sanitizeMetaPayloadObject,
  isDataConsentProvided,
};
