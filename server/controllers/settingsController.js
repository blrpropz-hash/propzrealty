const SiteSettings = require('../models/SiteSettings');
const {
  normalizeHomepageSections,
  normalizeLayoutMode,
  normalizeHomepageBlocks,
  serializeHomepagePublic,
  serializeHomepageAdmin,
  DEFAULT_SECTIONS,
} = require('../lib/homepageSections');

const isSafeHttpUrl = (url) => {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const normalizeFaqs = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      question: String(item?.question || '').trim(),
      answer: String(item?.answer || '').trim(),
    }))
    .filter((item) => item.question && item.answer)
    .slice(0, 20);
};

const MAX_HOME_HERO_BANNERS = 6;

const normalizeHomeHeroBanners = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      url: String(item?.url || '').trim(),
      alt: String(item?.alt || '').trim().slice(0, 200),
    }))
    .filter((item) => item.url && isSafeHttpUrl(item.url))
    .slice(0, MAX_HOME_HERO_BANNERS);
};

const digitsOnly = (value, max = 15) => String(value || '').replace(/\D/g, '').slice(0, max);

const DEFAULT_DESKTOP_LINKS = [
  { id: 'home', label: 'Home', href: '/', external: false, enabled: true, order: 0 },
  { id: 'projects', label: 'Projects', href: '/projects', external: false, enabled: true, order: 1 },
  { id: 'blog', label: 'Blog', href: '/blog', external: false, enabled: true, order: 2 },
  { id: 'about', label: 'About', href: '/about', external: false, enabled: true, order: 3 },
  { id: 'why-propz', label: 'Why Propz Realty', href: '/why-propz', external: false, enabled: true, order: 4 },
];

const DEFAULT_HEADER_CTAS = [
  { id: 'call', type: 'tel', label: 'Call', href: '', action: '', enabled: true, order: 0 },
  { id: 'custom-search', type: 'action', label: 'Custom Search', href: '', action: 'custom_search', enabled: true, order: 1 },
];

const DEFAULT_FOOTER_COLUMNS = [
  {
    id: 'explore',
    title: 'Explore',
    enabled: true,
    order: 0,
    links: [
      { id: 'f-home', label: 'Home', href: '/', external: false, enabled: true, order: 0 },
      { id: 'f-projects', label: 'Projects', href: '/projects', external: false, enabled: true, order: 1 },
      { id: 'f-blog', label: 'Blog', href: '/blog', external: false, enabled: true, order: 2 },
      { id: 'f-shortlist', label: 'Shortlist', href: '/shortlist', external: false, enabled: true, order: 3 },
    ],
  },
  {
    id: 'company',
    title: 'Company',
    enabled: true,
    order: 1,
    links: [
      { id: 'f-why', label: 'Why Propz Realty', href: '/why-propz', external: false, enabled: true, order: 0 },
      { id: 'f-builders', label: 'Builders', href: '/developers', external: false, enabled: true, order: 1 },
      { id: 'f-contact', label: 'Contact', href: '/contact', external: false, enabled: true, order: 2 },
      { id: 'f-privacy', label: 'Privacy Policy', href: '/privacy-policy', external: false, enabled: true, order: 3 },
      { id: 'f-terms', label: 'Terms & Conditions', href: '/terms', external: false, enabled: true, order: 4 },
      { id: 'f-disclaimer', label: 'Disclaimer', href: '/disclaimer', external: false, enabled: true, order: 5 },
      { id: 'f-sitemap', label: 'Sitemap', href: '/sitemap', external: false, enabled: true, order: 6 },
      { id: 'f-llms', label: 'llms.txt', href: '/llms.txt', external: true, enabled: true, order: 7 },
    ],
  },
  {
    id: 'account',
    title: 'Account',
    enabled: true,
    order: 2,
    links: [
      { id: 'f-login', label: 'Sign In', href: '/login', external: false, enabled: true, order: 0 },
    ],
  },
];

const normalizeNavLinks = (value, fallback = []) => {
  const source = Array.isArray(value) ? value : fallback;
  return source
    .map((item, index) => ({
      id: String(item?.id || `link-${index}`).trim().slice(0, 64),
      label: String(item?.label || '').trim().slice(0, 80),
      href: String(item?.href || '').trim().slice(0, 500),
      external: Boolean(item?.external),
      enabled: item?.enabled !== false,
      order: Number.isFinite(Number(item?.order)) ? Number(item.order) : index,
    }))
    .filter((item) => item.label && item.href)
    .sort((a, b) => a.order - b.order)
    .slice(0, 30);
};

const normalizeHeaderCtas = (value, fallback = DEFAULT_HEADER_CTAS) => {
  const source = Array.isArray(value) ? value : fallback;
  const allowedTypes = new Set(['tel', 'link', 'whatsapp', 'action']);
  return source
    .map((item, index) => {
      const type = allowedTypes.has(String(item?.type || '')) ? String(item.type) : 'link';
      return {
        id: String(item?.id || `cta-${index}`).trim().slice(0, 64),
        type,
        label: String(item?.label || '').trim().slice(0, 40),
        href: String(item?.href || '').trim().slice(0, 500),
        action: String(item?.action || '').trim().slice(0, 40),
        enabled: item?.enabled !== false,
        order: Number.isFinite(Number(item?.order)) ? Number(item.order) : index,
      };
    })
    .filter((item) => item.label)
    .sort((a, b) => a.order - b.order)
    .slice(0, 8);
};

const normalizeFooterColumns = (value, fallback = DEFAULT_FOOTER_COLUMNS) => {
  const source = Array.isArray(value) ? value : fallback;
  return source
    .map((col, index) => ({
      id: String(col?.id || `col-${index}`).trim().slice(0, 64),
      title: String(col?.title || '').trim().slice(0, 60),
      enabled: col?.enabled !== false,
      order: Number.isFinite(Number(col?.order)) ? Number(col.order) : index,
      links: normalizeNavLinks(col?.links, []),
    }))
    .filter((col) => col.title)
    .sort((a, b) => a.order - b.order)
    .slice(0, 6);
};

const normalizeContact = (value = {}) => {
  const social = value.social || {};
  const normalizeSocialUrl = (raw) => {
    const url = String(raw || '').trim().slice(0, 500);
    if (!url) return '';
    return isSafeHttpUrl(url) ? url : '';
  };
  return {
    phonePrimary: digitsOnly(value.phonePrimary, 15) || '8951615151',
    // Single Propz contact number — secondary intentionally unused.
    phoneSecondary: '',
    whatsapp: digitsOnly(value.whatsapp, 15) || '8951615151',
    email: String(value.email || '').trim().toLowerCase().slice(0, 120) || 'getintouch@propzrealty.in',
    address: String(value.address || '').trim().slice(0, 400),
    mapsUrl: (() => {
      const url = String(value.mapsUrl || '').trim().slice(0, 500);
      return url && isSafeHttpUrl(url) ? url : '';
    })(),
    businessHours: String(value.businessHours || '').trim().slice(0, 120),
    social: {
      instagram: normalizeSocialUrl(social.instagram),
      facebook: normalizeSocialUrl(social.facebook),
      linkedin: normalizeSocialUrl(social.linkedin),
      youtube: normalizeSocialUrl(social.youtube),
      x: normalizeSocialUrl(social.x),
    },
  };
};

const normalizeBranding = (value = {}, legacy = {}) => {
  const pickUrl = (raw) => {
    const url = String(raw || '').trim().slice(0, 500);
    if (!url) return '';
    return isSafeHttpUrl(url) ? url : '';
  };
  const siteName =
    String(value.siteName || legacy.siteName || '').trim().slice(0, 80) || 'Propz Realty';
  const logoUrl = pickUrl(value.logoUrl || legacy.logoUrl);
  return {
    siteName,
    logoUrl,
    darkLogoUrl: pickUrl(value.darkLogoUrl),
    faviconUrl: pickUrl(value.faviconUrl),
    defaultSeoImageUrl: pickUrl(value.defaultSeoImageUrl),
  };
};

const ensureBlogNavLink = (links = []) => {
  const hasBlog = links.some(
    (item) => item.id === 'blog' || String(item.href || '').replace(/\/+$/, '') === '/blog',
  );
  if (hasBlog) return links;
  const maxOrder = links.reduce((max, item) => Math.max(max, Number(item.order) || 0), -1);
  return [
    ...links,
    { id: 'blog', label: 'Blog', href: '/blog', external: false, enabled: true, order: maxOrder + 1 },
  ].sort((a, b) => a.order - b.order);
};

const normalizeNavigation = (value = {}) => ({
  desktopLinks: ensureBlogNavLink(normalizeNavLinks(value.desktopLinks, DEFAULT_DESKTOP_LINKS)),
  mobileLinks: ensureBlogNavLink(
    normalizeNavLinks(
      value.mobileLinks && value.mobileLinks.length ? value.mobileLinks : value.desktopLinks,
      DEFAULT_DESKTOP_LINKS,
    ),
  ),
  headerCtas: normalizeHeaderCtas(value.headerCtas, DEFAULT_HEADER_CTAS),
  showAreasMenu: value.showAreasMenu !== false,
});

const normalizeFooter = (value = {}) => ({
  companyDescription: String(value.companyDescription || '').trim().slice(0, 600),
  copyrightText: String(value.copyrightText || '').trim().slice(0, 200),
  disclaimerText: String(value.disclaimerText || '').trim().slice(0, 2000),
  reraText: String(value.reraText || '').trim().slice(0, 500),
  showContact: value.showContact !== false,
  showSocial: value.showSocial !== false,
  columns: normalizeFooterColumns(value.columns, DEFAULT_FOOTER_COLUMNS),
});

/** Ensure public payload always has complete nested defaults. */
const serializeSettings = (doc) => {
  const raw = doc?.toObject ? doc.toObject({ versionKey: false }) : { ...(doc || {}) };
  const branding = normalizeBranding(raw.branding || {}, {
    siteName: raw.siteName,
    logoUrl: raw.logoUrl,
  });
  const contact = normalizeContact(raw.contact || {});
  const navigation = normalizeNavigation(raw.navigation || {});
  const footer = normalizeFooter(raw.footer || {});

  return {
    ...raw,
    siteName: branding.siteName || raw.siteName || 'Propz Realty',
    logoUrl: branding.logoUrl || raw.logoUrl || '',
    homeFaqs: Array.isArray(raw.homeFaqs) ? raw.homeFaqs : [],
    homeHeroBanners: Array.isArray(raw.homeHeroBanners) ? raw.homeHeroBanners : [],
    contact,
    branding,
    navigation,
    footer,
    homepage: serializeHomepagePublic(raw.homepage || {}),
  };
};

const getSettings = async (_req, res, next) => {
  try {
    let settings = await SiteSettings.findById('singleton');
    if (!settings) {
      settings = await SiteSettings.create({ _id: 'singleton' });
    }
    return res.status(200).json({ data: serializeSettings(settings) });
  } catch (error) {
    return next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const { assertNoUnknownKeys, SETTINGS_ALLOWED_KEYS } = require('../utils/adminRequestValidation');
    const gate = assertNoUnknownKeys(req.body, SETTINGS_ALLOWED_KEYS);
    if (!gate.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: gate.errors });
    }

    const body = req.body || {};
    const update = { updatedAt: new Date() };

    if (typeof body.logoUrl === 'string') {
      const trimmed = body.logoUrl.trim();
      if (trimmed && !isSafeHttpUrl(trimmed)) {
        return next({ statusCode: 400, message: 'logoUrl must be a valid http/https URL', errors: [] });
      }
      update.logoUrl = trimmed;
      update['branding.logoUrl'] = trimmed;
    }

    if (typeof body.siteName === 'string' && body.siteName.trim()) {
      const name = body.siteName.trim().slice(0, 80);
      update.siteName = name;
      update['branding.siteName'] = name;
    }

    if (body.homeFaqs !== undefined) {
      update.homeFaqs = normalizeFaqs(body.homeFaqs);
    }

    if (body.homeHeroBanners !== undefined) {
      update.homeHeroBanners = normalizeHomeHeroBanners(body.homeHeroBanners);
    }

    if (body.contact !== undefined) {
      update.contact = normalizeContact(body.contact);
    }

    if (body.branding !== undefined) {
      const branding = normalizeBranding(body.branding, {
        siteName: body.siteName,
        logoUrl: body.logoUrl,
      });
      update.branding = branding;
      // Keep legacy top-level fields in sync for older clients
      if (branding.siteName) update.siteName = branding.siteName;
      if (branding.logoUrl !== undefined) update.logoUrl = branding.logoUrl;
    }

    if (body.navigation !== undefined) {
      update.navigation = normalizeNavigation(body.navigation);
    }

    if (body.footer !== undefined) {
      update.footer = normalizeFooter(body.footer);
    }

    const settings = await SiteSettings.findByIdAndUpdate(
      'singleton',
      { $set: update },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    );

    return res.status(200).json({ message: 'Settings updated', data: serializeSettings(settings) });
  } catch (error) {
    return next(error);
  }
};

const getHomepageAdmin = async (_req, res, next) => {
  try {
    let settings = await SiteSettings.findById('singleton');
    if (!settings) {
      settings = await SiteSettings.create({ _id: 'singleton' });
    }
    return res.status(200).json({
      data: serializeHomepageAdmin(settings.homepage || {}),
      defaults: DEFAULT_SECTIONS,
    });
  } catch (error) {
    return next(error);
  }
};

/** Public draft preview for authenticated admin homepage preview. */
const getHomepageDraftPreview = async (_req, res, next) => {
  try {
    let settings = await SiteSettings.findById('singleton');
    if (!settings) {
      settings = await SiteSettings.create({ _id: 'singleton' });
    }
    const admin = serializeHomepageAdmin(settings.homepage || {});
    return res.status(200).json({
      data: {
        sections: admin.draftSections,
        draftUpdatedAt: admin.draftUpdatedAt,
        isDraftPreview: true,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const saveHomepageDraft = async (req, res, next) => {
  try {
    const { assertNoUnknownKeys, HOMEPAGE_DRAFT_ALLOWED_KEYS } = require('../utils/adminRequestValidation');
    const gate = assertNoUnknownKeys(req.body, HOMEPAGE_DRAFT_ALLOWED_KEYS);
    if (!gate.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: gate.errors });
    }

    const sections = normalizeHomepageSections(req.body?.sections ?? req.body?.draftSections);
    const now = new Date();
    const update = {
      'homepage.draftSections': sections,
      'homepage.draftUpdatedAt': now,
      updatedAt: now,
    };
    if (req.body?.layoutMode !== undefined) {
      update['homepage.layoutMode'] = normalizeLayoutMode(req.body.layoutMode);
    }
    if (req.body?.blocks !== undefined) {
      update['homepage.blocks'] = normalizeHomepageBlocks(req.body.blocks);
    }
    const settings = await SiteSettings.findByIdAndUpdate(
      'singleton',
      { $set: update },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    );
    return res.status(200).json({
      message: 'Homepage draft saved',
      data: serializeHomepageAdmin(settings.homepage || {}),
    });
  } catch (error) {
    return next(error);
  }
};

const publishHomepage = async (req, res, next) => {
  try {
    let settings = await SiteSettings.findById('singleton');
    if (!settings) {
      settings = await SiteSettings.create({ _id: 'singleton' });
    }

    const fromBody = Array.isArray(req.body?.sections) ? req.body.sections : null;
    const draftSource =
      fromBody ||
      (settings.homepage?.draftSections?.length
        ? settings.homepage.draftSections
        : settings.homepage?.publishedSections);
    const sections = normalizeHomepageSections(draftSource);
    const layoutMode = normalizeLayoutMode(req.body?.layoutMode ?? settings.homepage?.layoutMode);
    const blocksSource = req.body?.blocks !== undefined ? req.body.blocks : settings.homepage?.blocks;
    const blocks = normalizeHomepageBlocks(blocksSource);
    const now = new Date();

    settings = await SiteSettings.findByIdAndUpdate(
      'singleton',
      {
        $set: {
          'homepage.draftSections': sections,
          'homepage.publishedSections': sections,
          'homepage.draftUpdatedAt': now,
          'homepage.publishedAt': now,
          'homepage.layoutMode': layoutMode,
          'homepage.blocks': blocks,
          updatedAt: now,
        },
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    );

    return res.status(200).json({
      message: 'Homepage published',
      data: serializeHomepageAdmin(settings.homepage || {}),
      public: serializeHomepagePublic(settings.homepage || {}),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
  getHomepageAdmin,
  getHomepageDraftPreview,
  saveHomepageDraft,
  publishHomepage,
  normalizeHomeHeroBanners,
  serializeSettings,
  MAX_HOME_HERO_BANNERS,
  DEFAULT_DESKTOP_LINKS,
  DEFAULT_FOOTER_COLUMNS,
};
