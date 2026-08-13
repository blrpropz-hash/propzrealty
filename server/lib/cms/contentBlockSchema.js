/**
 * Universal CMS content block — shared by Project pageLayout, CmsPage, Blog bodyBlocks.
 * Additive & versioned; unknown types are preserved but skipped at render.
 */

const HEADING_LEVELS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'quote', 'div']);
const BODY_FORMATS = new Set(['markdown', 'html']);
const ALIGNS = new Set(['left', 'center', 'right']);

const BLOCK_TYPES = new Set([
  'hero',
  'richText',
  'heading',
  'image',
  'gallery',
  'video',
  'cta',
  'faq',
  'table',
  'list',
  'stats',
  'cards',
  'floorPlans',
  'masterPlan',
  'amenities',
  'location',
  'map',
  'developer',
  'expertOpinion',
  'similarProjects',
  'customHtml',
  'navTabs',
  'offerBar',
  'whyChoose',
  'spacer',
  'divider',
  'highlights',
  'about',
]);

const makeId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `blk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

const clampString = (value, max = 20000) => String(value ?? '').slice(0, max);

const MAX_CONTENT_BLOCKS = 100;
const MAX_PROP_KEYS = 40;
const MAX_PROP_DEPTH = 3;

const sanitizeProps = (value, depth = 0) => {
  if (value == null) return {};
  if (depth > MAX_PROP_DEPTH) return {};
  if (typeof value === 'string') return clampString(value, 20000);
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeProps(item, depth + 1));
  }
  if (typeof value !== 'object') return {};
  const out = {};
  for (const [key, raw] of Object.entries(value).slice(0, MAX_PROP_KEYS)) {
    const safeKey = String(key || '').slice(0, 64);
    if (!safeKey || safeKey.startsWith('$')) continue;
    out[safeKey] = sanitizeProps(raw, depth + 1);
  }
  return out;
};

const normalizeStyle = (style) => {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return undefined;
  const out = {};
  if (style.background != null) out.background = clampString(style.background, 200);
  if (style.align && ALIGNS.has(String(style.align))) out.align = String(style.align);
  if (style.spacing && typeof style.spacing === 'object') {
    const spacing = {};
    for (const key of ['mt', 'mb', 'px']) {
      const n = Number(style.spacing[key]);
      if (Number.isFinite(n)) spacing[key] = Math.max(-8, Math.min(24, n));
    }
    if (Object.keys(spacing).length) out.spacing = spacing;
  }
  return Object.keys(out).length ? out : undefined;
};

const normalizeVisibility = (visibility) => {
  if (!visibility || typeof visibility !== 'object') return undefined;
  const out = {};
  if (visibility.desktop !== undefined) out.desktop = Boolean(visibility.desktop);
  if (visibility.mobile !== undefined) out.mobile = Boolean(visibility.mobile);
  return Object.keys(out).length ? out : undefined;
};

/**
 * @param {unknown} raw
 * @param {number} index
 * @returns {object|null}
 */
const normalizeContentBlock = (raw, index = 0) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const type = String(raw.type || '').trim();
  if (!type) return null;

  const headingLevel = String(raw.headingLevel || '').trim().toLowerCase();
  const bodyFormat = String(raw.bodyFormat || 'markdown').trim().toLowerCase();

  const block = {
    id: String(raw.id || '').trim() || makeId(),
    type: BLOCK_TYPES.has(type) ? type : type.slice(0, 64),
    enabled: raw.enabled !== false,
    order: Number.isFinite(Number(raw.order)) ? Number(raw.order) : index,
    version: 1,
    props:
      raw.props && typeof raw.props === 'object' && !Array.isArray(raw.props)
        ? sanitizeProps(raw.props)
        : {},
  };

  if (raw.eyebrow != null) block.eyebrow = clampString(raw.eyebrow, 200);
  if (raw.title != null) block.title = clampString(raw.title, 500);
  if (raw.subtitle != null) block.subtitle = clampString(raw.subtitle, 500);
  if (raw.body != null) block.body = clampString(raw.body, 100000);
  if (HEADING_LEVELS.has(headingLevel)) block.headingLevel = headingLevel;
  if (BODY_FORMATS.has(bodyFormat)) block.bodyFormat = bodyFormat;

  const style = normalizeStyle(raw.style);
  if (style) block.style = style;
  const visibility = normalizeVisibility(raw.visibility);
  if (visibility) block.visibility = visibility;

  return block;
};

/**
 * @param {unknown} value
 * @returns {object[]}
 */
const normalizeContentBlocks = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, MAX_CONTENT_BLOCKS)
    .map((item, index) => normalizeContentBlock(item, index))
    .filter(Boolean)
    .sort((a, b) => a.order - b.order)
    .map((block, index) => ({ ...block, order: index }));
};

/**
 * Strip eyebrow when it duplicates the title (case-insensitive).
 * @param {object} block
 */
const dedupeEyebrowTitle = (block) => {
  if (!block || typeof block !== 'object') return block;
  const eye = String(block.eyebrow || '').trim().toLowerCase();
  const title = String(block.title || '').trim().toLowerCase();
  if (eye && title && eye === title) {
    return { ...block, eyebrow: '' };
  }
  return block;
};

/**
 * Count H1 heading blocks (enabled only).
 * @param {object[]} blocks
 */
const countH1Blocks = (blocks) =>
  (blocks || []).filter(
    (b) =>
      b &&
      b.enabled !== false &&
      (b.headingLevel === 'h1' || (b.type === 'hero' && (!b.headingLevel || b.headingLevel === 'h1'))),
  ).length;

module.exports = {
  BLOCK_TYPES,
  HEADING_LEVELS,
  MAX_CONTENT_BLOCKS,
  makeId,
  normalizeContentBlock,
  normalizeContentBlocks,
  dedupeEyebrowTitle,
  countH1Blocks,
};
