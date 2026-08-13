/**
 * Task 4 — admin CMS / settings / CRM / bulk / shortlist validation helpers.
 * Hand-rolled (no Zod). Does not alter Task 2 projectWriteAllowlist.
 */
const {
  collectUnknownKeys,
  hasOwn,
  isValidMongoId,
  AUTH_LIMITS,
} = require('./authInputValidation');
const { clampString } = require('./inputValidation');
const { containsMongoOperatorKey, isHttpsUrl } = require('./requestValidation');
const { isValidUsername, normalizeUsername } = require('./usernameRules');

const BULK_ID_MAX = 200;
const SHORTLIST_MAX = 50;
const SAVED_SEARCH_MAX = 20;
const CMS_HTML_MAX = 500_000;
const IMPORT_REPORT_MAX_FIELDS = 40;
const IMPORT_FIELD_VALUE_MAX = 50_000;

const PROJECT_IMPORT_FIELD_IDS = Object.freeze([
  'about',
  'amenities',
  'location',
  'faq',
  'floorPlans',
  'developer',
  'expertOpinion',
  'gallery',
  'video',
  'whyChoose',
  'masterPlan',
  'heroTitle',
  'description',
]);

const BLOG_IMPORT_FIELD_IDS = Object.freeze([
  'title',
  'excerpt',
  'content',
  'seoTitle',
  'seoDescription',
  'seoKeywords',
  'author',
]);

const SETTINGS_ALLOWED_KEYS = Object.freeze([
  'logoUrl',
  'siteName',
  'homeFaqs',
  'homeHeroBanners',
  'contact',
  'branding',
  'navigation',
  'footer',
]);

const HOMEPAGE_DRAFT_ALLOWED_KEYS = Object.freeze([
  'sections',
  'draftSections',
  'layoutMode',
  'blocks',
]);

const STATIC_PAGE_DRAFT_ALLOWED_KEYS = Object.freeze([
  'draft',
  'layoutMode',
  'draftBlocks',
  'status',
  'unarchive',
  // legacy body-as-draft content fields
  'title',
  'subtitle',
  'eyebrow',
  'body',
  'heroImageUrl',
  'images',
  'ctaText',
  'ctaLink',
  'ctaLabel',
  'ctaHref',
  'bookingTitle',
  'bookingSubtitle',
  'seoTitle',
  'seoDescription',
  'ogImage',
  'canonicalUrl',
  'noindex',
  'sections',
  'metaTitle',
  'metaDescription',
  'heroImage',
]);

const BLOG_ALLOWED_KEYS = Object.freeze([
  'slug',
  'title',
  'excerpt',
  'content',
  'seoTitle',
  'seoDescription',
  'seoKeywords',
  'featuredImage',
  'author',
  'expertTitle',
  'projectSlug',
  'projectUrl',
  'isPublished',
  'publishedAt',
  'sortOrder',
  'bodyMode',
  'bodyBlocks',
]);

const SEO_ALLOWED_KEYS = Object.freeze([
  'slug',
  'bhk',
  'propertyType',
  'areaSlug',
  'areaLabel',
  'title',
  'description',
  'h1',
  'intro',
  'canonicalUrl',
  'seoKeywords',
  'isPublished',
  'featured',
  'sortOrder',
]);

const HERO_SLIDE_ALLOWED_KEYS = Object.freeze([
  'desktopImageUrl',
  'mobileImageUrl',
  'heading',
  'subtitle',
  'cta1Label',
  'cta1Url',
  'cta2Label',
  'cta2Url',
  'overlayStrength',
  'textAlignment',
  'animationType',
  'sortOrder',
  'isEnabled',
  'showText',
  'scheduleStart',
  'scheduleEnd',
]);

const LEAD_QUERY_ALLOWED_KEYS = Object.freeze([
  'page',
  'limit',
  'status',
  'pipeline',
  'phone',
  'location',
  'projectInterested',
  'project',
  'source',
  'search',
  'followUp',
  'followUpFrom',
  'followUpTo',
  'sort',
]);

const LEAD_SORT_VALUES = Object.freeze(['', 'followup', 'follow_up', 'created', 'created_at']);

const ACTIVITY_QUERY_ALLOWED_KEYS = Object.freeze([
  'page',
  'limit',
  'userId',
  'action',
  'entityType',
  'search',
]);

const isSafeAdminUrl = (value, { allowRelative = true, maxLen = 500 } = {}) => {
  const raw = String(value || '').trim();
  if (!raw) return true;
  if (raw.length > maxLen) return false;
  if (/^(javascript|data|file|vbscript):/i.test(raw)) return false;
  if (allowRelative && raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('..')) {
    return true;
  }
  if (isHttpsUrl(raw, { maxLen })) return true;
  try {
    const u = new URL(raw);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

const parseBulkIdList = (raw, { max = BULK_ID_MAX, requireNonEmpty = true } = {}) => {
  const errors = [];
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && containsMongoOperatorKey(raw)) {
    return { ok: false, errors: ['Request contains unsupported operators'], ids: [] };
  }

  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.ids) ? raw.ids : [];
  if (!Array.isArray(list)) {
    return { ok: false, errors: ['ids must be an array'], ids: [] };
  }
  if (list.length > max) {
    errors.push(`At most ${max} ids are allowed`);
  }

  const ids = [];
  const seen = new Set();
  for (const item of list.slice(0, max)) {
    if (item && typeof item === 'object') {
      errors.push('Each id must be a string ObjectId');
      break;
    }
    const id = String(item || '').trim();
    if (!id) continue;
    if (!isValidMongoId(id)) {
      errors.push('Invalid project id in list');
      break;
    }
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }

  if (requireNonEmpty && !ids.length && !errors.length) {
    errors.push('Select at least one project');
  }

  if (errors.length) return { ok: false, errors, ids: [] };
  return { ok: true, errors: [], ids };
};

const parseDeveloperCreateBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];

  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }

  const unknown = collectUnknownKeys(input, ['name', 'username', 'password']);
  if (unknown.length) errors.push(`Unsupported fields: ${unknown.join(', ')}`);

  if (hasOwn(input, 'role') || hasOwn(input, 'email') || hasOwn(input, 'phone')) {
    errors.push('Protected account fields cannot be set');
  }

  const name = clampString(input.name, 120);
  if (!name || name.length < 2) errors.push('Name is required');

  if (!isValidUsername(input.username)) {
    errors.push('Username must be 3–32 characters: lowercase letters, numbers, and underscores only.');
  }

  const password = typeof input.password === 'string' ? input.password : '';
  if (!password || password.length < 6) {
    errors.push('Password must be at least 6 characters');
  } else if (password.length > AUTH_LIMITS.passwordMax) {
    errors.push('Password is too long');
  } else if (/\s/.test(password)) {
    errors.push('Password cannot contain spaces');
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    value: {
      name,
      username: normalizeUsername(input.username),
      password,
    },
  };
};

const parseSafePagination = (query, { defaultLimit = 20, maxLimit = 100 } = {}) => {
  const pageRaw = Number.parseInt(String(query?.page ?? '1'), 10);
  const limitRaw = Number.parseInt(String(query?.limit ?? String(defaultLimit)), 10);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.min(pageRaw, 10_000) : 1;
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, maxLimit) : defaultLimit;
  return { page, limit, skip: (page - 1) * limit };
};

const parseLeadListQuery = (query) => {
  const input = query && typeof query === 'object' ? query : {};
  const errors = [];

  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Query contains unsupported operators'] };
  }

  const unknown = collectUnknownKeys(input, LEAD_QUERY_ALLOWED_KEYS);
  if (unknown.length) errors.push(`Unsupported query fields: ${unknown.join(', ')}`);

  const pagination = parseSafePagination(input, { defaultLimit: 20, maxLimit: 100 });
  const sort = clampString(input.sort, 20).toLowerCase();
  if (sort && !LEAD_SORT_VALUES.includes(sort)) {
    errors.push('Invalid sort');
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    value: {
      ...pagination,
      status: input.status !== undefined ? clampString(input.status, 40) : '',
      pipeline: input.pipeline !== undefined ? clampString(input.pipeline, 20) : '',
      phone: clampString(input.phone, 20),
      location: clampString(input.location, 80),
      projectInterested: clampString(input.projectInterested || input.project, 120),
      source: input.source !== undefined ? clampString(input.source, 40) : '',
      search: clampString(input.search, 100),
      followUp: clampString(input.followUp, 20).toLowerCase(),
      followUpFrom: clampString(input.followUpFrom, 40),
      followUpTo: clampString(input.followUpTo, 40),
      sort,
    },
  };
};

const parseActivityListQuery = (query) => {
  const input = query && typeof query === 'object' ? query : {};
  const errors = [];
  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Query contains unsupported operators'] };
  }
  const unknown = collectUnknownKeys(input, ACTIVITY_QUERY_ALLOWED_KEYS);
  if (unknown.length) errors.push(`Unsupported query fields: ${unknown.join(', ')}`);

  const userId = clampString(input.userId, 64);
  if (userId && !isValidMongoId(userId)) errors.push('Invalid userId');

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      ...parseSafePagination(input, { defaultLimit: 20, maxLimit: 100 }),
      userId,
      action: clampString(input.action, 80),
      entityType: clampString(input.entityType, 40),
      search: clampString(input.search, 100),
    },
  };
};

const parseShortlistBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];
  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }
  const unknown = collectUnknownKeys(input, ['shortlist']);
  if (unknown.length) errors.push(`Unsupported fields: ${unknown.join(', ')}`);

  if (!Array.isArray(input.shortlist)) {
    errors.push('shortlist must be an array');
    return { ok: false, errors };
  }
  if (input.shortlist.length > SHORTLIST_MAX) {
    errors.push(`shortlist cannot exceed ${SHORTLIST_MAX} items`);
  }

  const ids = [];
  const seen = new Set();
  for (const item of input.shortlist.slice(0, SHORTLIST_MAX)) {
    const id = String(item || '').trim();
    if (!id) continue;
    if (!isValidMongoId(id)) {
      errors.push('Each shortlist item must be a valid project id');
      break;
    }
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { shortlist: ids } };
};

const parseSavedSearchesBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];
  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }
  const unknown = collectUnknownKeys(input, ['savedSearches']);
  if (unknown.length) errors.push(`Unsupported fields: ${unknown.join(', ')}`);

  if (!Array.isArray(input.savedSearches)) {
    errors.push('savedSearches must be an array');
    return { ok: false, errors };
  }
  if (input.savedSearches.length > SAVED_SEARCH_MAX) {
    errors.push(`savedSearches cannot exceed ${SAVED_SEARCH_MAX} items`);
  }

  const savedSearches = [];
  for (const entry of input.savedSearches.slice(0, SAVED_SEARCH_MAX)) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      errors.push('Each saved search must be an object');
      break;
    }
    if (containsMongoOperatorKey(entry)) {
      errors.push('savedSearches contain unsupported operators');
      break;
    }
    const name = clampString(entry.name, 80);
    if (!name) continue;
    const filters =
      entry.filters && typeof entry.filters === 'object' && !Array.isArray(entry.filters)
        ? entry.filters
        : {};
    if (containsMongoOperatorKey(filters)) {
      errors.push('saved search filters contain unsupported operators');
      break;
    }
    const priceMin = Number(filters.priceMin);
    const priceMax = Number(filters.priceMax);
    savedSearches.push({
      name,
      filters: {
        type: clampString(filters.type || 'all', 40) || 'all',
        status: clampString(filters.status || 'all', 40) || 'all',
        area: clampString(filters.area || 'all', 80) || 'all',
        bhk: clampString(filters.bhk || 'all', 20) || 'all',
        possession: clampString(filters.possession || 'all', 40) || 'all',
        searchQuery: clampString(filters.searchQuery, 120),
        priceMin: Number.isFinite(priceMin) ? Math.max(0, Math.min(500, priceMin)) : 0,
        priceMax: Number.isFinite(priceMax) ? Math.max(0, Math.min(500, priceMax)) : 500,
      },
      createdAt: entry.createdAt ? new Date(entry.createdAt) : new Date(),
    });
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { savedSearches } };
};

const assertNoUnknownKeys = (body, allowedKeys) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }
  const unknown = collectUnknownKeys(input, allowedKeys);
  if (unknown.length) {
    return { ok: false, errors: [`Unsupported fields: ${unknown.join(', ')}`] };
  }
  return { ok: true, errors: [] };
};

const sanitizeImportReport = (report) => {
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    return { ok: false, errors: ['report must be an object'], report: null };
  }
  if (containsMongoOperatorKey(report)) {
    return { ok: false, errors: ['report contains unsupported operators'], report: null };
  }
  const fieldsIn =
    report.fields && typeof report.fields === 'object' && !Array.isArray(report.fields)
      ? report.fields
      : null;
  if (!fieldsIn) {
    return { ok: false, errors: ['report.fields is required'], report: null };
  }
  const keys = Object.keys(fieldsIn);
  if (keys.length > IMPORT_REPORT_MAX_FIELDS) {
    return { ok: false, errors: ['report.fields has too many entries'], report: null };
  }

  const fields = {};
  for (const key of keys) {
    const safeKey = clampString(key, 64);
    if (!safeKey || safeKey.startsWith('$')) {
      return { ok: false, errors: ['report contains unsupported operators'], report: null };
    }
    const entry = fieldsIn[key];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      return { ok: false, errors: ['report.fields entries must be objects'], report: null };
    }
    if (containsMongoOperatorKey(entry)) {
      return { ok: false, errors: ['report contains unsupported operators'], report: null };
    }
    let value = entry.value;
    if (typeof value === 'string') {
      value = value.slice(0, IMPORT_FIELD_VALUE_MAX);
    } else if (value && typeof value === 'object') {
      if (containsMongoOperatorKey(value)) {
        return { ok: false, errors: ['report contains unsupported operators'], report: null };
      }
      try {
        const json = JSON.stringify(value);
        if (json.length > IMPORT_FIELD_VALUE_MAX) {
          return { ok: false, errors: [`report field "${safeKey}" is too large`], report: null };
        }
      } catch {
        return { ok: false, errors: ['report field could not be serialized'], report: null };
      }
    }
    fields[safeKey] = {
      value,
      confidence: Number.isFinite(Number(entry.confidence))
        ? Math.max(0, Math.min(100, Number(entry.confidence)))
        : 0,
      source: clampString(entry.source, 40),
    };
  }

  return {
    ok: true,
    errors: [],
    report: {
      sourceType: clampString(report.sourceType, 40),
      fields,
      overallConfidence: Number.isFinite(Number(report.overallConfidence))
        ? Number(report.overallConfidence)
        : undefined,
    },
  };
};

const parseImportApplyBody = (body, { kind = 'project' } = {}) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];
  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }

  const allowed = [
    'projectId',
    'blogId',
    'report',
    'overwrite',
    'fieldAllowlist',
    'googleDocUrl',
    'url',
    'html',
  ];
  const unknown = collectUnknownKeys(input, allowed);
  if (unknown.length) errors.push(`Unsupported fields: ${unknown.join(', ')}`);

  let projectId = '';
  let blogId = '';
  if (kind === 'project') {
    projectId = clampString(input.projectId, 64);
    if (!isValidMongoId(projectId)) errors.push('A valid projectId is required');
  } else if (hasOwn(input, 'blogId') && String(input.blogId || '').trim()) {
    blogId = clampString(input.blogId, 64);
    if (!isValidMongoId(blogId)) errors.push('Invalid blogId');
  }

  if (typeof input.html === 'string' && input.html.length > CMS_HTML_MAX) {
    errors.push('html payload is too large');
  }

  const googleDocUrl = clampString(input.googleDocUrl || input.url, 500);
  if (googleDocUrl) {
    try {
      const u = new URL(googleDocUrl);
      const host = u.hostname.toLowerCase();
      const okHost =
        host === 'docs.google.com' || host.endsWith('.google.com') || host === 'drive.google.com';
      if (u.protocol !== 'https:' || !okHost) {
        errors.push('Invalid googleDocUrl');
      }
    } catch {
      errors.push('Invalid googleDocUrl');
    }
  }

  let report;
  if (hasOwn(input, 'report') && input.report != null) {
    const sanitized = sanitizeImportReport(input.report);
    if (!sanitized.ok) errors.push(...sanitized.errors);
    else report = sanitized.report;
  }

  const serverFields = kind === 'blog' ? BLOG_IMPORT_FIELD_IDS : PROJECT_IMPORT_FIELD_IDS;
  let fieldAllowlist;
  if (Array.isArray(input.fieldAllowlist)) {
    if (input.fieldAllowlist.length > 40) {
      errors.push('fieldAllowlist is too large');
    } else {
      fieldAllowlist = input.fieldAllowlist
        .map((f) => clampString(f, 64))
        .filter((f) => serverFields.includes(f))
        .slice(0, 40);
    }
  }

  const overwrite = input.overwrite === true || input.overwrite === 'true';

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      projectId,
      blogId,
      report,
      overwrite,
      fieldAllowlist,
      googleDocUrl,
      html: typeof input.html === 'string' ? input.html.slice(0, CMS_HTML_MAX) : undefined,
    },
  };
};

const parseHeroReorderBody = (body) => {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = [];
  if (containsMongoOperatorKey(input)) {
    return { ok: false, errors: ['Request contains unsupported operators'] };
  }
  const unknown = collectUnknownKeys(input, ['order']);
  if (unknown.length) errors.push(`Unsupported fields: ${unknown.join(', ')}`);

  if (!Array.isArray(input.order) || input.order.length === 0) {
    errors.push('order array is required');
    return { ok: false, errors };
  }
  if (input.order.length > 12) {
    errors.push('order cannot exceed 12 items');
  }

  const order = [];
  for (const id of input.order.slice(0, 12)) {
    const sid = String(id || '').trim();
    if (!isValidMongoId(sid)) {
      errors.push('Invalid hero slide id in order');
      break;
    }
    order.push(sid);
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { order } };
};

const clampBlogPayloadFields = (payload) => {
  const out = { ...payload };
  out.title = clampString(out.title, 200);
  out.excerpt = clampString(out.excerpt, 1000);
  out.content = clampString(out.content, 200_000);
  out.seoTitle = clampString(out.seoTitle, 200);
  out.seoDescription = clampString(out.seoDescription, 500);
  out.seoKeywords = clampString(out.seoKeywords, 300);
  out.featuredImage = clampString(out.featuredImage, 500);
  out.author = clampString(out.author, 120);
  out.expertTitle = clampString(out.expertTitle, 120);
  out.projectUrl = clampString(out.projectUrl, 500);
  if (out.featuredImage && !isSafeAdminUrl(out.featuredImage)) {
    const err = new Error('Invalid featuredImage URL');
    err.statusCode = 400;
    throw err;
  }
  if (out.projectUrl && !isSafeAdminUrl(out.projectUrl)) {
    const err = new Error('Invalid projectUrl');
    err.statusCode = 400;
    throw err;
  }
  if (Array.isArray(out.bodyBlocks) && out.bodyBlocks.length > 100) {
    out.bodyBlocks = out.bodyBlocks.slice(0, 100);
  }
  out.sortOrder = Number.isFinite(Number(out.sortOrder))
    ? Math.max(-10000, Math.min(10000, Number(out.sortOrder)))
    : 0;
  return out;
};

const clampSeoPayloadFields = (payload) => {
  const out = { ...payload };
  out.title = clampString(out.title, 200);
  out.description = clampString(out.description, 2000);
  out.h1 = clampString(out.h1, 200);
  out.intro = clampString(out.intro, 5000);
  out.canonicalUrl = clampString(out.canonicalUrl, 500);
  out.seoKeywords = clampString(out.seoKeywords, 300);
  out.areaLabel = out.areaLabel ? clampString(out.areaLabel, 120) : null;
  out.bhk = out.bhk ? clampString(out.bhk, 20) : null;
  out.propertyType = clampString(out.propertyType || 'apartment', 40);
  if (out.canonicalUrl && !isSafeAdminUrl(out.canonicalUrl)) {
    const err = new Error('Invalid canonicalUrl');
    err.statusCode = 400;
    throw err;
  }
  out.sortOrder = Number.isFinite(Number(out.sortOrder))
    ? Math.max(-10000, Math.min(10000, Number(out.sortOrder)))
    : 0;
  return out;
};

module.exports = {
  BULK_ID_MAX,
  SHORTLIST_MAX,
  SAVED_SEARCH_MAX,
  CMS_HTML_MAX,
  PROJECT_IMPORT_FIELD_IDS,
  BLOG_IMPORT_FIELD_IDS,
  SETTINGS_ALLOWED_KEYS,
  HOMEPAGE_DRAFT_ALLOWED_KEYS,
  STATIC_PAGE_DRAFT_ALLOWED_KEYS,
  BLOG_ALLOWED_KEYS,
  SEO_ALLOWED_KEYS,
  HERO_SLIDE_ALLOWED_KEYS,
  isSafeAdminUrl,
  parseBulkIdList,
  parseDeveloperCreateBody,
  parseSafePagination,
  parseLeadListQuery,
  parseActivityListQuery,
  parseShortlistBody,
  parseSavedSearchesBody,
  assertNoUnknownKeys,
  sanitizeImportReport,
  parseImportApplyBody,
  parseHeroReorderBody,
  clampBlogPayloadFields,
  clampSeoPayloadFields,
};
