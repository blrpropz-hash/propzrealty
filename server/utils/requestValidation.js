/**
 * Task 3B — shared request validation for high-risk public/write endpoints.
 * Hand-rolled (no Zod). Complements authInputValidation.js (Task 3A).
 */
const mongoose = require('mongoose');
const { clampString, isValidEmail, PUBLIC_LEAD_LIMITS } = require('./inputValidation');
const {
  isValidMongoId,
  isValidPhoneDigits,
  normalizePhoneDigits,
  collectUnknownKeys,
  hasOwn,
  validateName,
  AUTH_LIMITS,
} = require('./authInputValidation');

const MONGO_OPERATOR_KEY_RE = /^\$/;

const PUBLIC_ACTIVITY_ACTIONS = Object.freeze([
  'compare.add',
  'compare.remove',
  'compare.clear',
  'filter.apply',
  'shortlist.add',
  'shortlist.remove',
  'chatbot.session.start',
  'chatbot.preset.apply',
  'chatbot.search.submit',
  'chatbot.project.open',
]);

const PUBLIC_ACTIVITY_ALLOWED_KEYS = Object.freeze([
  'action',
  'sessionId',
  'entityType',
  'entityId',
  'entityName',
  'details',
  'metadata',
  'path',
  'page',
]);

const BROCHURE_ALLOWED_KEYS = Object.freeze([
  'projectId',
  'brochureUrl',
  'projectName',
  'source',
  'pageUrl',
  'deviceType',
  'name',
  'phone',
  'email',
  'userId',
  'sessionId',
]);

const ADVISOR_ALLOWED_KEYS = Object.freeze(['projectId', 'project', 'messages']);

const ADVISOR_FORBIDDEN_KEYS = Object.freeze([
  'model',
  'temperature',
  'system',
  'systemPrompt',
  'max_tokens',
  'maxTokens',
  'apiKey',
  'api_key',
  'anthropic',
  'tools',
  'tool_choice',
  'stream',
  'top_p',
  'top_k',
  'stop_sequences',
  'metadata',
]);

const LEAD_CREATE_ALLOWED_KEYS = Object.freeze([
  'name',
  'phone',
  'email',
  'budget',
  'configuration',
  'location',
  'projectInterested',
  'source',
  'note',
  'userId',
  'selectedProjects',
  'preferredVisitDate',
  'preferredVisitTime',
  'dataConsent',
  'website',
  'otpProofToken',
  'projectId',
  'projectName',
  'leadSource',
  'pageUrl',
  'pageType',
  'deviceType',
  // Intentionally NOT allowlisted for customer OTP/session create:
  // status, assignedAgent, nextFollowUpAt, activityTimeline, notes, conversion*, CRM fields
]);

const EXPERT_MEETING_ALLOWED_KEYS = Object.freeze([
  'name',
  'phone',
  'email',
  'calendlyInviteeUri',
  'calendlyEventUri',
  'meetingLink',
  'meetingDate',
  'meetingTime',
  'source',
  'projectId',
  'notes',
  'note',
  'otpProofToken',
  'recaptchaToken',
  'captchaToken',
  'dataConsent',
]);

const ADVISOR_LIMITS = Object.freeze({
  maxMessages: 24,
  maxMessageLen: 2000,
  maxTotalChars: 24000,
  maxProjectJson: 120000,
});

const ACTIVITY_LIMITS = Object.freeze({
  sessionId: 120,
  entityType: 40,
  entityId: 120,
  entityName: 120,
  details: 260,
  path: 200,
  metadataKeys: 24,
  metadataStringLen: 200,
  metadataDepth: 2,
  metadataArrayLen: 20,
});

const BROCHURE_LIMITS = Object.freeze({
  projectId: 120,
  brochureUrl: 1000,
  projectName: 200,
  source: 120,
  pageUrl: 500,
  deviceType: 32,
  nameMin: 1,
  nameMax: 120,
  userId: 64,
  sessionId: 120,
});

/** Safe public project fields for Anthropic grounding (no URLs/binaries/admin internals). */
const ADVISOR_PROJECT_FIELDS = Object.freeze([
  '_id',
  'name',
  'title',
  'publicDisplayName',
  'slug',
  'location',
  'builder',
  'developer',
  'area',
  'type',
  'status',
  'priceRange',
  'price',
  'pricePerSqft',
  'sizes',
  'units',
  'possession',
  'rera',
  'unitConfigs',
  'description',
  'heroTitle',
  'highlightItems',
  'amenities',
  'faqs',
  'specifications',
  'connectivity',
  'nearbyPlaces',
  'detailSections',
  'masterPlan',
  'latitude',
  'longitude',
]);

const containsMongoOperatorKey = (value, depth = 0) => {
  if (depth > 6) return true;
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => containsMongoOperatorKey(item, depth + 1));
  }
  for (const key of Object.keys(value)) {
    if (MONGO_OPERATOR_KEY_RE.test(key)) return true;
    if (containsMongoOperatorKey(value[key], depth + 1)) return true;
  }
  return false;
};

const isSafeProjectId = (value) => {
  const id = String(value || '').trim();
  if (!id || id.length > BROCHURE_LIMITS.projectId) return false;
  if (id.includes('$') || id.includes('{') || id.includes('}')) return false;
  // ObjectId or slug-like identifier used by the app
  return /^[a-zA-Z0-9_-]+$/.test(id);
};

const isHttpsUrl = (value, { maxLen = 1000, allowedHosts = null } = {}) => {
  const raw = String(value || '').trim();
  if (!raw || raw.length > maxLen) return false;
  if (/[\s<>"']/.test(raw)) return false;
  if (/^(javascript|data|file|vbscript|about):/i.test(raw)) return false;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  if (allowedHosts && allowedHosts.length) {
    const host = url.hostname.toLowerCase();
    const ok = allowedHosts.some((h) => host === h || host.endsWith(`.${h}`));
    if (!ok) return false;
  }
  return true;
};

/** Relative site path or https URL for brochure assets. */
const isSafeBrochureUrl = (value) => {
  const raw = String(value || '').trim();
  if (!raw || raw.length > BROCHURE_LIMITS.brochureUrl) return false;
  if (/[\0\r\n]/.test(raw)) return false;
  if (/^(javascript|data|file|vbscript|about):/i.test(raw)) return false;
  if (raw.startsWith('/')) {
    if (raw.startsWith('//')) return false;
    if (raw.includes('..')) return false;
    return /^\/[A-Za-z0-9._~:/?#\[\]@!$&'()*+,;=%-]+$/.test(raw);
  }
  return isHttpsUrl(raw, { maxLen: BROCHURE_LIMITS.brochureUrl });
};

const isSafePageUrl = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return true;
  if (raw.length > BROCHURE_LIMITS.pageUrl) return false;
  if (/^(javascript|data|file|vbscript):/i.test(raw)) return false;
  if (raw.startsWith('/')) {
    return !raw.includes('..') && !raw.startsWith('//');
  }
  return isHttpsUrl(raw, { maxLen: BROCHURE_LIMITS.pageUrl });
};

const isCalendlyApiUri = (value) => {
  if (!value) return true;
  return isHttpsUrl(value, {
    maxLen: 500,
    allowedHosts: ['api.calendly.com'],
  });
};

const isSafeMeetingLink = (value) => {
  if (!value) return true;
  return isHttpsUrl(value, {
    maxLen: 500,
    allowedHosts: [
      'calendly.com',
      'api.calendly.com',
      'zoom.us',
      'meet.google.com',
      'teams.microsoft.com',
    ],
  });
};

const sanitizeFlatMetadata = (metadata, limits = ACTIVITY_LIMITS) => {
  if (metadata === undefined || metadata === null) {
    return { ok: true, value: {} };
  }
  if (typeof metadata !== 'object' || Array.isArray(metadata)) {
    return { ok: false, errors: ['metadata must be an object'] };
  }
  if (containsMongoOperatorKey(metadata)) {
    return { ok: false, errors: ['metadata contains unsupported operators'] };
  }

  const out = {};
  const entries = Object.entries(metadata).slice(0, limits.metadataKeys);
  if (Object.keys(metadata).length > limits.metadataKeys) {
    return { ok: false, errors: ['metadata has too many keys'] };
  }

  for (const [key, raw] of entries) {
    const safeKey = clampString(key, 64);
    if (!safeKey || MONGO_OPERATOR_KEY_RE.test(safeKey)) {
      return { ok: false, errors: ['metadata contains unsupported keys'] };
    }
    if (raw === null || raw === undefined) continue;
    if (typeof raw === 'string') {
      out[safeKey] = clampString(raw, limits.metadataStringLen);
    } else if (typeof raw === 'number') {
      if (!Number.isFinite(raw)) {
        return { ok: false, errors: ['metadata contains invalid numbers'] };
      }
      out[safeKey] = raw;
    } else if (typeof raw === 'boolean') {
      out[safeKey] = raw;
    } else if (Array.isArray(raw)) {
      if (raw.length > limits.metadataArrayLen) {
        return { ok: false, errors: ['metadata arrays are too large'] };
      }
      out[safeKey] = raw.slice(0, limits.metadataArrayLen).map((item) => {
        if (typeof item === 'string') return clampString(item, limits.metadataStringLen);
        if (typeof item === 'number' && Number.isFinite(item)) return item;
        if (typeof item === 'boolean') return item;
        return null;
      }).filter((item) => item !== null);
    } else if (typeof raw === 'object') {
      // Depth 1 only — flatten nested objects to scalars
      const nested = {};
      const nestedEntries = Object.entries(raw).slice(0, limits.metadataKeys);
      for (const [nk, nv] of nestedEntries) {
        const nestedKey = clampString(nk, 64);
        if (!nestedKey || MONGO_OPERATOR_KEY_RE.test(nestedKey)) continue;
        if (typeof nv === 'string') nested[nestedKey] = clampString(nv, limits.metadataStringLen);
        else if (typeof nv === 'number' && Number.isFinite(nv)) nested[nestedKey] = nv;
        else if (typeof nv === 'boolean') nested[nestedKey] = nv;
      }
      out[safeKey] = nested;
    } else {
      return { ok: false, errors: ['metadata contains unsupported value types'] };
    }
  }

  return { ok: true, value: out };
};

const parsePublicActivityBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];

  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }

  const unknownKeys = collectUnknownKeys(input, PUBLIC_ACTIVITY_ALLOWED_KEYS);
  if (unknownKeys.length) {
    errors.push(`Unsupported fields: ${unknownKeys.join(', ')}`);
  }

  const action = clampString(input.action, 64);
  if (!action || !PUBLIC_ACTIVITY_ACTIONS.includes(action)) {
    errors.push('Unsupported activity action');
  }

  const sessionId = clampString(input.sessionId, ACTIVITY_LIMITS.sessionId);
  if (!sessionId) {
    errors.push('sessionId is required');
  }

  const entityType = clampString(input.entityType, ACTIVITY_LIMITS.entityType);
  const entityId = clampString(input.entityId, ACTIVITY_LIMITS.entityId);
  if (entityId && !isSafeProjectId(entityId) && !/^[a-zA-Z0-9_.:-]{1,120}$/.test(entityId)) {
    errors.push('Invalid entityId');
  }
  // When entity looks like ObjectId for project opens, require valid format
  if (entityId && /^[a-fA-F0-9]{24}$/.test(entityId) && !isValidMongoId(entityId)) {
    errors.push('Invalid projectId');
  }

  const entityName = clampString(input.entityName, ACTIVITY_LIMITS.entityName);
  const details = clampString(input.details, ACTIVITY_LIMITS.details);
  const path = clampString(input.path || input.page, ACTIVITY_LIMITS.path);

  const metaResult = sanitizeFlatMetadata(input.metadata);
  if (!metaResult.ok) errors.push(...metaResult.errors);

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    value: {
      action,
      sessionId,
      entityType,
      entityId,
      entityName,
      details,
      path,
      metadata: metaResult.value,
    },
  };
};

const parseBrochureDownloadBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];

  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }

  const unknownKeys = collectUnknownKeys(input, BROCHURE_ALLOWED_KEYS);
  if (unknownKeys.length) {
    errors.push(`Unsupported fields: ${unknownKeys.join(', ')}`);
  }

  const projectId = clampString(input.projectId, BROCHURE_LIMITS.projectId);
  if (!projectId || !isSafeProjectId(projectId)) {
    errors.push('Invalid projectId');
  }

  const brochureUrl = clampString(input.brochureUrl, BROCHURE_LIMITS.brochureUrl);
  if (!brochureUrl || !isSafeBrochureUrl(brochureUrl)) {
    errors.push('Invalid brochureUrl');
  }

  const projectName = clampString(input.projectName, BROCHURE_LIMITS.projectName);
  const source = clampString(input.source || 'Grab Lowest Cost', BROCHURE_LIMITS.source) || 'Grab Lowest Cost';
  const pageUrl = clampString(input.pageUrl, BROCHURE_LIMITS.pageUrl);
  if (pageUrl && !isSafePageUrl(pageUrl)) {
    errors.push('Invalid pageUrl');
  }
  const deviceType = clampString(input.deviceType, BROCHURE_LIMITS.deviceType);

  let name;
  if (hasOwn(input, 'name') && input.name !== undefined && input.name !== null && String(input.name).trim() !== '') {
    const nameResult = validateName(input.name, { required: false });
    if (!nameResult.ok) errors.push(nameResult.message);
    else if (nameResult.value && nameResult.value.length > BROCHURE_LIMITS.nameMax) {
      errors.push(`Name must be at most ${BROCHURE_LIMITS.nameMax} characters`);
    } else {
      name = nameResult.value;
    }
  }

  let phone = '';
  if (hasOwn(input, 'phone') && String(input.phone || '').trim() !== '') {
    phone = normalizePhoneDigits(input.phone);
    if (!isValidPhoneDigits(phone)) {
      errors.push('Invalid phone');
    }
  }

  let email = '';
  if (hasOwn(input, 'email') && String(input.email || '').trim() !== '') {
    email = clampString(String(input.email).trim().toLowerCase(), AUTH_LIMITS.emailMax);
    if (!isValidEmail(email)) {
      errors.push('Invalid email');
    }
  }

  const userId = clampString(input.userId, BROCHURE_LIMITS.userId);
  if (userId && !isValidMongoId(userId) && !/^[a-zA-Z0-9_-]{1,64}$/.test(userId)) {
    errors.push('Invalid userId');
  }

  const sessionId = clampString(input.sessionId, BROCHURE_LIMITS.sessionId);

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    value: {
      projectId,
      brochureUrl,
      projectName,
      source,
      pageUrl,
      deviceType,
      name: name || '',
      phone,
      email,
      userId,
      sessionId,
    },
  };
};

const parseAdvisorChatBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];

  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }

  for (const forbidden of ADVISOR_FORBIDDEN_KEYS) {
    if (hasOwn(input, forbidden)) {
      errors.push(`Field "${forbidden}" is not allowed`);
    }
  }

  const unknownKeys = collectUnknownKeys(input, ADVISOR_ALLOWED_KEYS);
  if (unknownKeys.length) {
    errors.push(`Unsupported fields: ${unknownKeys.join(', ')}`);
  }

  let projectId = '';
  if (hasOwn(input, 'projectId') && String(input.projectId || '').trim()) {
    projectId = String(input.projectId).trim();
    if (!isValidMongoId(projectId) && !isSafeProjectId(projectId)) {
      errors.push('Invalid projectId');
    }
  }

  // Compatibility: extract id from client project object, but do not trust its content.
  if (!projectId && input.project && typeof input.project === 'object' && !Array.isArray(input.project)) {
    if (containsMongoOperatorKey(input.project)) {
      errors.push('project contains unsupported operators');
    } else {
      const fromClient = String(input.project._id || input.project.id || '').trim();
      if (fromClient && (isValidMongoId(fromClient) || isSafeProjectId(fromClient))) {
        projectId = fromClient;
      }
    }
  }

  if (!projectId) {
    errors.push('projectId is required');
  }

  if (!Array.isArray(input.messages)) {
    errors.push('messages must be an array');
  } else if (input.messages.length === 0) {
    errors.push('Messages required');
  } else if (input.messages.length > ADVISOR_LIMITS.maxMessages) {
    errors.push(`messages cannot exceed ${ADVISOR_LIMITS.maxMessages} items`);
  }

  const messages = [];
  let totalChars = 0;
  if (Array.isArray(input.messages)) {
    for (const m of input.messages.slice(0, ADVISOR_LIMITS.maxMessages + 1)) {
      if (!m || typeof m !== 'object' || Array.isArray(m)) {
        errors.push('Each message must be an object');
        break;
      }
      if (containsMongoOperatorKey(m)) {
        errors.push('messages contain unsupported operators');
        break;
      }
      const role = String(m.role || '').trim();
      if (role !== 'user' && role !== 'assistant') {
        errors.push('Invalid message role');
        break;
      }
      const contentRaw =
        typeof m.content === 'string' ? m.content : typeof m.text === 'string' ? m.text : '';
      if (typeof contentRaw !== 'string') {
        errors.push('Message content must be a string');
        break;
      }
      const content = contentRaw.trim();
      if (!content) continue;
      if (content.length > ADVISOR_LIMITS.maxMessageLen) {
        errors.push(`Each message must be at most ${ADVISOR_LIMITS.maxMessageLen} characters`);
        break;
      }
      totalChars += content.length;
      if (totalChars > ADVISOR_LIMITS.maxTotalChars) {
        errors.push('Total message payload is too large');
        break;
      }
      messages.push({ role, content });
    }
  }

  let start = 0;
  while (start < messages.length && messages[start].role === 'assistant') start += 1;
  const normalizedMessages = messages.slice(start);

  if (!errors.length && normalizedMessages.length === 0) {
    errors.push('Messages required');
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    value: {
      projectId,
      messages: normalizedMessages,
    },
  };
};

const pickAdvisorProjectFields = (doc) => {
  if (!doc || typeof doc !== 'object') return {};
  const raw = doc.toObject ? doc.toObject({ versionKey: false }) : { ...doc };
  const out = {};
  for (const key of ADVISOR_PROJECT_FIELDS) {
    if (raw[key] !== undefined) out[key] = raw[key];
  }
  if (typeof out.description === 'string' && out.description.length > 6000) {
    out.description = `${out.description.slice(0, 6000)}…`;
  }
  // Drop nested URL-heavy masterPlan image fields if present
  if (out.masterPlan && typeof out.masterPlan === 'object') {
    const mp = { ...out.masterPlan };
    delete mp.image;
    delete mp.imageUrl;
    delete mp.url;
    out.masterPlan = mp;
  }
  return out;
};

const LEAD_SOURCE_VALUES = Object.freeze([
  'Chatbot',
  'Site Visit',
  'shortlist_booking',
  'Form',
  'WhatsApp',
  'Phone Call',
  'Referral',
  'Website',
  'MagicBricks',
  '99Acres',
  'Walk-in',
  'CRM',
]);

/** Customer-facing create via /api/leads — CRM source only when actor is agent (handled in controller). */
const CUSTOMER_LEAD_SOURCES = Object.freeze(LEAD_SOURCE_VALUES.filter((s) => s !== 'CRM'));

const parseLeadCreateBody = (body, { actorRole = null } = {}) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];

  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }

  // Explicitly reject internal CRM / admin fields even if also "unknown"
  const internalDenied = [
    'status',
    'assignedAgent',
    'assignedTo',
    'nextFollowUpAt',
    'activityTimeline',
    'notes',
    'conversionData',
    'conversion',
    'owner',
    'salesOwner',
    'isConverted',
    'closedAt',
    'adminNotes',
  ];
  for (const field of internalDenied) {
    if (hasOwn(input, field)) {
      errors.push(`Field "${field}" cannot be set`);
    }
  }

  const unknownKeys = collectUnknownKeys(input, LEAD_CREATE_ALLOWED_KEYS);
  if (unknownKeys.length) {
    errors.push(`Unsupported fields: ${unknownKeys.join(', ')}`);
  }

  if (String(input.website || '').trim()) {
    return { ok: false, errors: ['Invalid request'] };
  }

  const name = clampString(input.name, PUBLIC_LEAD_LIMITS.name);
  if (!name) errors.push('Lead name is required');

  const phone = normalizePhoneDigits(input.phone);
  if (!isValidPhoneDigits(phone)) errors.push('Phone number must be exactly 10 digits');

  let email = '';
  const trimmedEmail = String(input.email || '').trim().toLowerCase();
  if (trimmedEmail) {
    email = clampString(trimmedEmail, PUBLIC_LEAD_LIMITS.email);
    if (!isValidEmail(email)) errors.push('Invalid email format');
  }

  let source = clampString(input.source || 'Website', 40) || 'Website';
  const allowedSources = actorRole === 'agent' ? LEAD_SOURCE_VALUES : CUSTOMER_LEAD_SOURCES;
  if (!allowedSources.includes(source)) {
    errors.push('Invalid source');
  }

  const note = clampString(input.note, PUBLIC_LEAD_LIMITS.note);
  const budget = clampString(input.budget, PUBLIC_LEAD_LIMITS.budget);
  const configuration = clampString(input.configuration, PUBLIC_LEAD_LIMITS.configuration);
  const location = clampString(input.location, PUBLIC_LEAD_LIMITS.location);
  const projectInterested = clampString(input.projectInterested, PUBLIC_LEAD_LIMITS.projectInterested);
  const preferredVisitDate = clampString(input.preferredVisitDate, PUBLIC_LEAD_LIMITS.preferredVisitDate);
  const preferredVisitTime = clampString(input.preferredVisitTime, PUBLIC_LEAD_LIMITS.preferredVisitTime);
  const userId = clampString(input.userId, PUBLIC_LEAD_LIMITS.userId);
  const projectId = clampString(input.projectId, PUBLIC_LEAD_LIMITS.projectId);
  if (projectId && !isSafeProjectId(projectId)) {
    errors.push('Invalid projectId');
  }
  const projectName = clampString(input.projectName, PUBLIC_LEAD_LIMITS.projectName);
  const leadSource = clampString(input.leadSource, PUBLIC_LEAD_LIMITS.leadSource);
  const pageUrl = clampString(input.pageUrl, PUBLIC_LEAD_LIMITS.pageUrl);
  if (pageUrl && !isSafePageUrl(pageUrl)) errors.push('Invalid pageUrl');
  const pageType = clampString(input.pageType, PUBLIC_LEAD_LIMITS.pageType);
  const deviceType = clampString(input.deviceType, PUBLIC_LEAD_LIMITS.deviceType);

  let selectedProjects = [];
  if (hasOwn(input, 'selectedProjects')) {
    if (!Array.isArray(input.selectedProjects)) {
      errors.push('selectedProjects must be an array');
    } else if (input.selectedProjects.length > 50) {
      errors.push('selectedProjects is too large');
    } else {
      selectedProjects = input.selectedProjects
        .map((item) => clampString(item, 120))
        .filter(Boolean)
        .slice(0, 50);
    }
  }

  if (actorRole !== 'user' && actorRole !== 'agent' && actorRole !== 'admin') {
    if (!isDataConsentTrue(input)) {
      // Consent checked in controller when no logged-in user — keep soft here
    }
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    value: {
      name,
      phone,
      email,
      budget,
      configuration,
      location,
      projectInterested,
      source,
      note,
      userId,
      selectedProjects,
      preferredVisitDate,
      preferredVisitTime,
      projectId,
      projectName,
      leadSource,
      pageUrl,
      pageType,
      deviceType,
      dataConsent: isDataConsentTrue(input),
    },
  };
};

const isDataConsentTrue = (body) =>
  body?.dataConsent === true || body?.dataConsent === 'true';

const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const parseExpertMeetingBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];

  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }

  const unknownKeys = collectUnknownKeys(input, EXPERT_MEETING_ALLOWED_KEYS);
  if (unknownKeys.length) {
    errors.push(`Unsupported fields: ${unknownKeys.join(', ')}`);
  }

  const nameResult = validateName(input.name, { required: true });
  if (!nameResult.ok) errors.push(nameResult.message);
  else if (nameResult.value.length < 2) errors.push('Name is required');

  const phone = normalizePhoneDigits(input.phone);
  if (!isValidPhoneDigits(phone)) errors.push('Phone number must be exactly 10 digits');

  let email = '';
  if (hasOwn(input, 'email') && String(input.email || '').trim()) {
    email = clampString(String(input.email).trim().toLowerCase(), AUTH_LIMITS.emailMax);
    if (!isValidEmail(email)) errors.push('Invalid email');
  }

  const calendlyInviteeUri = clampString(input.calendlyInviteeUri, 500);
  const calendlyEventUri = clampString(input.calendlyEventUri, 500);
  if (calendlyInviteeUri && !isCalendlyApiUri(calendlyInviteeUri)) {
    errors.push('Invalid calendlyInviteeUri');
  }
  if (calendlyEventUri && !isCalendlyApiUri(calendlyEventUri)) {
    errors.push('Invalid calendlyEventUri');
  }

  const meetingLink = clampString(input.meetingLink, 500);
  if (meetingLink && !isSafeMeetingLink(meetingLink)) {
    errors.push('Invalid meetingLink');
  }

  const meetingDate = clampString(input.meetingDate, 32);
  if (meetingDate && !DATE_REGEX.test(meetingDate) && Number.isNaN(Date.parse(meetingDate))) {
    errors.push('Invalid meetingDate');
  }

  const meetingTime = clampString(input.meetingTime, 64);
  // Loose: allow empty or patterns normalized later by controller
  if (meetingTime && meetingTime.length > 64) {
    errors.push('Invalid meetingTime');
  }

  const source = clampString(input.source || 'Website - Expert CTA', 120) || 'Website - Expert CTA';
  const projectId = clampString(input.projectId, 120);
  if (projectId && !isSafeProjectId(projectId)) {
    errors.push('Invalid projectId');
  }

  const notes = clampString(input.notes || input.note, 2000);
  const otpProofToken = clampString(input.otpProofToken, 2048);

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    value: {
      name: nameResult.value,
      phone,
      email,
      calendlyInviteeUri,
      calendlyEventUri,
      meetingLink,
      meetingDate,
      meetingTime,
      source,
      projectId,
      notes,
      otpProofToken,
      dataConsent: isDataConsentTrue(input),
    },
  };
};

module.exports = {
  PUBLIC_ACTIVITY_ACTIONS,
  ADVISOR_PROJECT_FIELDS,
  ADVISOR_LIMITS,
  LEAD_SOURCE_VALUES,
  CUSTOMER_LEAD_SOURCES,
  containsMongoOperatorKey,
  isSafeProjectId,
  isSafeBrochureUrl,
  isHttpsUrl,
  isCalendlyApiUri,
  isSafeMeetingLink,
  isSafePageUrl,
  sanitizeFlatMetadata,
  parsePublicActivityBody,
  parseBrochureDownloadBody,
  parseAdvisorChatBody,
  pickAdvisorProjectFields,
  parseLeadCreateBody,
  parseExpertMeetingBody,
  DATE_REGEX,
  TIME_REGEX,
};
