/**
 * Normalize Project.pageLayout + masterPlan (additive CMS fields).
 */

const {
  normalizeContentBlocks,
  dedupeEyebrowTitle,
  makeId,
} = require('./contentBlockSchema');

const normalizeNavItems = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null;
      const label = String(item.label || '').trim().slice(0, 80);
      const targetSectionId = String(item.targetSectionId || item.target || '').trim().slice(0, 120);
      if (!label || !targetSectionId) return null;
      return {
        id: String(item.id || '').trim() || makeId(),
        label,
        targetSectionId,
        enabled: item.enabled !== false,
        order: Number.isFinite(Number(item.order)) ? Number(item.order) : index,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.order - b.order)
    .map((item, index) => ({ ...item, order: index }));
};

const normalizeMasterPlanImage = (item, index) => {
  if (!item || typeof item !== 'object') return null;
  const url = String(item.url || '').trim().slice(0, 1000);
  if (!url) return null;
  return {
    url,
    alt: String(item.alt || '').trim().slice(0, 300),
    order: Number.isFinite(Number(item.order)) ? Number(item.order) : index,
  };
};

/**
 * @param {unknown} value
 */
const normalizeMasterPlan = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      enabled: false,
      title: '',
      description: '',
      images: [],
      pdfUrl: '',
    };
  }
  const images = Array.isArray(value.images)
    ? value.images.map(normalizeMasterPlanImage).filter(Boolean)
    : [];
  images.sort((a, b) => a.order - b.order);
  return {
    enabled: Boolean(value.enabled),
    title: String(value.title || '').trim().slice(0, 200),
    description: String(value.description || '').trim().slice(0, 5000),
    images: images.map((img, index) => ({ ...img, order: index })),
    pdfUrl: String(value.pdfUrl || '').trim().slice(0, 1000),
  };
};

/**
 * True when master plan should render on the public site.
 * @param {object} masterPlan
 */
const isMasterPlanVisible = (masterPlan) => {
  const mp = normalizeMasterPlan(masterPlan);
  if (!mp.enabled) return false;
  return Boolean(mp.images.length || mp.pdfUrl);
};

/**
 * @param {unknown} value
 */
const normalizePageLayout = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      version: 1,
      mode: 'legacy',
      blocks: [],
      nav: [],
      seo: {},
    };
  }
  const mode = String(value.mode || 'legacy').trim().toLowerCase() === 'blocks' ? 'blocks' : 'legacy';
  const blocks = normalizeContentBlocks(value.blocks).map(dedupeEyebrowTitle);
  const nav = normalizeNavItems(value.nav);
  const seo =
    value.seo && typeof value.seo === 'object' && !Array.isArray(value.seo)
      ? {
          title: String(value.seo.title || '').trim().slice(0, 200),
          description: String(value.seo.description || '').trim().slice(0, 320),
          keywords: String(value.seo.keywords || '').trim().slice(0, 500),
        }
      : {};

  return {
    version: 1,
    mode,
    blocks,
    nav,
    seo,
  };
};

module.exports = {
  normalizePageLayout,
  normalizeMasterPlan,
  normalizeNavItems,
  isMasterPlanVisible,
};
