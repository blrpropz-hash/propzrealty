/**
 * Homepage Builder — fixed section catalog (not a generic CMS).
 * Defaults mirror current live homepage copy & order.
 *
 * Additive CMS opt-in: `layoutMode: 'blocks'` lets the homepage render from a
 * free-form CMS block list (see lib/cms/contentBlockSchema.js) instead of this
 * fixed section catalog. Default stays 'catalog' — zero behavior change.
 */

const { normalizeContentBlocks, dedupeEyebrowTitle } = require('./cms/contentBlockSchema');

const SECTION_IDS = [
  'hero',
  'heatmap',
  'collections',
  'builders',
  'featured',
  'video',
  'journey',
  'faq',
  'footer-directory',
];

const DEFAULT_SECTIONS = [
  {
    id: 'hero',
    enabled: false,
    order: 0,
    eyebrow: '',
    title: 'Propz Realty — Premium properties in Bengaluru',
    subtitle: '',
    description: '',
    ctaText: '',
    ctaLink: '',
    backgroundImageUrl: '',
  },
  {
    id: 'heatmap',
    enabled: true,
    order: 1,
    eyebrow: 'Bangalore Areas',
    title: "Let's Find Your Home With Tech",
    subtitle: '',
    description: '',
    ctaText: 'All in {area}',
    ctaLink: '/projects',
    backgroundImageUrl: '',
  },
  {
    id: 'collections',
    enabled: true,
    order: 2,
    eyebrow: 'Featured Collections',
    title: 'Best for Residential Home Buyers and Savvy Investors',
    subtitle:
      'More than a property portal, Propz Realty is your private property advisor. We take the time to understand your budget, commute, family priorities, and lifestyle before creating a personalized shortlist and arranging visits only to the most suitable homes.',
    description: '',
    ctaText: 'View collection',
    ctaLink: '/projects',
    backgroundImageUrl: '',
  },
  {
    id: 'builders',
    enabled: true,
    order: 3,
    eyebrow: 'Builders Showcase',
    title: "Bangalore's Finest Developers",
    subtitle: 'Swipe to explore builder portfolios with verified listings.',
    description: '',
    ctaText: 'View all',
    ctaLink: '/developers',
    backgroundImageUrl: '',
  },
  {
    id: 'featured',
    enabled: true,
    order: 4,
    eyebrow: 'Featured Projects',
    title: 'Browse by Category',
    subtitle: 'Swipe through premium inventory by property type.',
    description: '',
    ctaText: 'View all',
    ctaLink: '/projects',
    backgroundImageUrl: '',
  },
  {
    id: 'video',
    enabled: true,
    order: 5,
    eyebrow: 'Video Showcase',
    title: 'Experience projects before you visit',
    subtitle: 'Cinematic walkthroughs and developer stories.',
    description: '',
    ctaText: '',
    ctaLink: '',
    backgroundImageUrl: '',
  },
  {
    id: 'journey',
    enabled: true,
    order: 6,
    eyebrow: 'Buying Journey',
    title: 'An advisory-first path to your home',
    subtitle:
      'Private guidance from discovery to decision — curated for your family, not a self-serve listing portal.',
    description: '',
    ctaText: '',
    ctaLink: '',
    backgroundImageUrl: '',
  },
  {
    id: 'faq',
    enabled: true,
    order: 7,
    eyebrow: 'FAQ',
    title: 'Questions, answered with clarity',
    subtitle:
      'Straight answers on comparing homes, visits, documentation, and how Propz advises buyers.',
    description: '',
    ctaText: '',
    ctaLink: '',
    backgroundImageUrl: '',
  },
  {
    id: 'footer-directory',
    enabled: true,
    order: 8,
    eyebrow: 'Explore by locality',
    title: 'Homes across Bengaluru',
    subtitle: '',
    description: '',
    ctaText: '',
    ctaLink: '',
    backgroundImageUrl: '',
  },
];

const LABEL_BY_ID = {
  hero: 'Hero',
  heatmap: 'Heatmap',
  collections: 'Collections',
  builders: 'Builders',
  featured: 'Featured Projects',
  video: 'Video Showcase',
  journey: 'Journey',
  faq: 'FAQ',
  'footer-directory': 'Footer Directory',
};

const isSafeHttpUrl = (url) => {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const normalizeSection = (raw = {}, fallback = {}) => {
  const id = SECTION_IDS.includes(String(raw.id || fallback.id || ''))
    ? String(raw.id || fallback.id)
    : fallback.id;
  if (!id) return null;

  const bg = String(raw.backgroundImageUrl || '').trim().slice(0, 500);
  return {
    id,
    enabled: raw.enabled !== false,
    order: Number.isFinite(Number(raw.order)) ? Number(raw.order) : Number(fallback.order) || 0,
    eyebrow: String(raw.eyebrow ?? fallback.eyebrow ?? '').trim().slice(0, 80),
    title: String(raw.title ?? fallback.title ?? '').trim().slice(0, 200),
    subtitle: String(raw.subtitle ?? fallback.subtitle ?? '').trim().slice(0, 800),
    description: String(raw.description ?? fallback.description ?? '').trim().slice(0, 1200),
    ctaText: String(raw.ctaText ?? fallback.ctaText ?? '').trim().slice(0, 60),
    ctaLink: String(raw.ctaLink ?? fallback.ctaLink ?? '').trim().slice(0, 500),
    backgroundImageUrl: bg && isSafeHttpUrl(bg) ? bg : '',
  };
};

/** Merge stored sections with catalog defaults; ensure every id exists once. */
const normalizeHomepageSections = (value) => {
  const byId = new Map();
  const source = Array.isArray(value) ? value : [];
  source.forEach((item, index) => {
    const fallback = DEFAULT_SECTIONS.find((d) => d.id === item?.id) || {
      ...DEFAULT_SECTIONS[0],
      id: item?.id,
      order: index,
    };
    const normalized = normalizeSection(item, fallback);
    if (normalized) byId.set(normalized.id, normalized);
  });

  DEFAULT_SECTIONS.forEach((def) => {
    if (!byId.has(def.id)) byId.set(def.id, { ...def });
  });

  return [...byId.values()]
    .filter((s) => SECTION_IDS.includes(s.id))
    .sort((a, b) => a.order - b.order)
    .map((s, index) => ({ ...s, order: index }));
};

const normalizeLayoutMode = (value) => (String(value || '').trim().toLowerCase() === 'blocks' ? 'blocks' : 'catalog');

const normalizeHomepageBlocks = (value) => normalizeContentBlocks(value).map(dedupeEyebrowTitle);

const serializeHomepagePublic = (rawHomepage = {}) => {
  const published = normalizeHomepageSections(rawHomepage.publishedSections);
  return {
    sections: published,
    publishedAt: rawHomepage.publishedAt || null,
    layoutMode: normalizeLayoutMode(rawHomepage.layoutMode),
    blocks: normalizeHomepageBlocks(rawHomepage.blocks),
  };
};

const serializeHomepageAdmin = (rawHomepage = {}) => {
  const draft = normalizeHomepageSections(
    rawHomepage.draftSections?.length ? rawHomepage.draftSections : rawHomepage.publishedSections,
  );
  const published = normalizeHomepageSections(rawHomepage.publishedSections);
  return {
    draftSections: draft,
    publishedSections: published,
    draftUpdatedAt: rawHomepage.draftUpdatedAt || null,
    publishedAt: rawHomepage.publishedAt || null,
    layoutMode: normalizeLayoutMode(rawHomepage.layoutMode),
    blocks: normalizeHomepageBlocks(rawHomepage.blocks),
  };
};

module.exports = {
  SECTION_IDS,
  DEFAULT_SECTIONS,
  LABEL_BY_ID,
  normalizeHomepageSections,
  normalizeLayoutMode,
  normalizeHomepageBlocks,
  serializeHomepagePublic,
  serializeHomepageAdmin,
};
