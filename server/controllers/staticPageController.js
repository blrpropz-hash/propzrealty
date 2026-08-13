const StaticPage = require('../models/StaticPage');
const {
  PAGE_KEYS,
  PAGE_META,
  normalizeContent,
  getDefaultContent,
} = require('../lib/staticPageDefaults');
const { normalizeContentBlocks, dedupeEyebrowTitle } = require('../lib/cms/contentBlockSchema');
const {
  assertNoUnknownKeys,
  STATIC_PAGE_DRAFT_ALLOWED_KEYS,
} = require('../utils/adminRequestValidation');

const normalizeDraftBlocks = (blocks) =>
  normalizeContentBlocks(blocks).map(dedupeEyebrowTitle);

const serializePageAdmin = (doc) => {
  const raw = doc?.toObject ? doc.toObject({ versionKey: false }) : { ...(doc || {}) };
  const meta = PAGE_META[raw.key] || { label: raw.label, slug: raw.slug, path: `/${raw.slug}` };
  return {
    _id: raw._id,
    key: raw.key,
    slug: raw.slug || meta.slug,
    label: raw.label || meta.label,
    path: meta.path,
    status: raw.status || 'draft',
    layoutMode: raw.layoutMode || 'simple',
    draft: normalizeContent(raw.draft || {}, getDefaultContent(raw.key)),
    published: raw.published ? normalizeContent(raw.published, getDefaultContent(raw.key)) : null,
    draftBlocks: Array.isArray(raw.draftBlocks) ? raw.draftBlocks : [],
    publishedBlocks: Array.isArray(raw.publishedBlocks) ? raw.publishedBlocks : null,
    draftUpdatedAt: raw.draftUpdatedAt || null,
    publishedAt: raw.publishedAt || null,
    updatedAt: raw.updatedAt || null,
  };
};

const serializePagePublic = (doc) => {
  const admin = serializePageAdmin(doc);
  const content =
    admin.status === 'published' && admin.published
      ? admin.published
      : normalizeContent(getDefaultContent(admin.key));
  const blocks =
    admin.layoutMode === 'blocks' && admin.status === 'published' && admin.publishedBlocks
      ? admin.publishedBlocks
      : [];
  return {
    key: admin.key,
    slug: admin.slug,
    label: admin.label,
    path: admin.path,
    status: admin.status === 'published' ? 'published' : 'fallback',
    layoutMode: admin.layoutMode,
    content,
    blocks,
    publishedAt: admin.publishedAt,
  };
};

async function ensureStaticPages() {
  for (const key of PAGE_KEYS) {
    const meta = PAGE_META[key];
    const existing = await StaticPage.findOne({ key });
    if (existing) continue;
    const defaults = getDefaultContent(key);
    await StaticPage.create({
      key,
      slug: meta.slug,
      label: meta.label,
      status: 'published',
      draft: defaults,
      published: defaults,
      draftUpdatedAt: new Date(),
      publishedAt: new Date(),
    });
  }
}

const listAdminPages = async (_req, res, next) => {
  try {
    await ensureStaticPages();
    const pages = await StaticPage.find({ key: { $in: PAGE_KEYS } }).sort({ label: 1 });
    const byKey = new Map(pages.map((p) => [p.key, p]));
    const ordered = PAGE_KEYS.map((key) => serializePageAdmin(byKey.get(key))).filter(Boolean);
    return res.status(200).json({ data: ordered });
  } catch (error) {
    return next(error);
  }
};

const getAdminPage = async (req, res, next) => {
  try {
    await ensureStaticPages();
    const key = String(req.params.key || '').trim();
    if (!PAGE_KEYS.includes(key)) {
      return next({ statusCode: 404, message: 'Page not found', errors: [] });
    }
    const page = await StaticPage.findOne({ key });
    return res.status(200).json({ data: serializePageAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

const savePageDraft = async (req, res, next) => {
  try {
    await ensureStaticPages();
    const key = String(req.params.key || '').trim();
    if (!PAGE_KEYS.includes(key)) {
      return next({ statusCode: 404, message: 'Page not found', errors: [] });
    }

    const gate = assertNoUnknownKeys(req.body, STATIC_PAGE_DRAFT_ALLOWED_KEYS);
    if (!gate.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: gate.errors });
    }

    const draft = normalizeContent(req.body?.draft || req.body || {}, getDefaultContent(key));
    const now = new Date();
    const update = {
      draft,
      draftUpdatedAt: now,
    };
    if (req.body?.layoutMode === 'blocks' || req.body?.layoutMode === 'simple') {
      update.layoutMode = req.body.layoutMode;
    }
    if (Array.isArray(req.body?.draftBlocks)) {
      update.draftBlocks = normalizeDraftBlocks(req.body.draftBlocks);
    }
    if (req.body?.status === 'archived') {
      update.status = 'archived';
    } else if (req.body?.unarchive) {
      const current = await StaticPage.findOne({ key });
      update.status = current?.published ? 'published' : 'draft';
    } else {
      const current = await StaticPage.findOne({ key });
      if (current?.status === 'published') {
        // stay published but draft may differ until next publish
      } else if (current?.status !== 'archived') {
        update.status = 'draft';
      }
    }
    const page = await StaticPage.findOneAndUpdate({ key }, { $set: update }, { returnDocument: 'after' });
    return res.status(200).json({ message: 'Draft saved', data: serializePageAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

const publishPage = async (req, res, next) => {
  try {
    await ensureStaticPages();
    const key = String(req.params.key || '').trim();
    if (!PAGE_KEYS.includes(key)) {
      return next({ statusCode: 404, message: 'Page not found', errors: [] });
    }
    const page = await StaticPage.findOne({ key });
    const draft = normalizeContent(
      req.body?.draft || page.draft || {},
      getDefaultContent(key),
    );
    const now = new Date();
    page.draft = draft;
    page.published = draft;
    page.draftUpdatedAt = now;
    page.publishedAt = now;
    page.status = 'published';
    if (req.body?.layoutMode === 'blocks' || req.body?.layoutMode === 'simple') {
      page.layoutMode = req.body.layoutMode;
    }
    if (Array.isArray(req.body?.draftBlocks)) {
      page.draftBlocks = normalizeDraftBlocks(req.body.draftBlocks);
      page.publishedBlocks = page.draftBlocks;
    } else if (Array.isArray(page.draftBlocks) && page.draftBlocks.length) {
      page.publishedBlocks = page.draftBlocks;
    }
    await page.save();
    return res.status(200).json({ message: 'Page published', data: serializePageAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

const archivePage = async (req, res, next) => {
  try {
    const key = String(req.params.key || '').trim();
    if (!PAGE_KEYS.includes(key)) {
      return next({ statusCode: 404, message: 'Page not found', errors: [] });
    }
    const page = await StaticPage.findOneAndUpdate(
      { key },
      { $set: { status: 'archived' } },
      { returnDocument: 'after' },
    );
    return res.status(200).json({ message: 'Page archived', data: serializePageAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

/** Public published content (or defaults). Preview uses draft when ?preview=1 with admin auth handled by route. */
const getPublicPage = async (req, res, next) => {
  try {
    await ensureStaticPages();
    const key = String(req.params.key || '').trim();
    if (!PAGE_KEYS.includes(key)) {
      return next({ statusCode: 404, message: 'Page not found', errors: [] });
    }
    const page = await StaticPage.findOne({ key });
    if (page?.status === 'archived') {
      return res.status(200).json({
        data: {
          ...serializePagePublic(page),
          status: 'archived',
          content: normalizeContent(getDefaultContent(key)),
        },
      });
    }
    return res.status(200).json({ data: serializePagePublic(page) });
  } catch (error) {
    return next(error);
  }
};

const getDraftPreview = async (req, res, next) => {
  try {
    await ensureStaticPages();
    const key = String(req.params.key || '').trim();
    if (!PAGE_KEYS.includes(key)) {
      return next({ statusCode: 404, message: 'Page not found', errors: [] });
    }
    const page = await StaticPage.findOne({ key });
    const admin = serializePageAdmin(page);
    return res.status(200).json({
      data: {
        key: admin.key,
        slug: admin.slug,
        label: admin.label,
        path: admin.path,
        status: 'draft-preview',
        layoutMode: admin.layoutMode,
        content: admin.draft,
        blocks: admin.draftBlocks || [],
        isDraftPreview: true,
        draftUpdatedAt: admin.draftUpdatedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listAdminPages,
  getAdminPage,
  savePageDraft,
  publishPage,
  archivePage,
  getPublicPage,
  getDraftPreview,
  ensureStaticPages,
  serializePagePublic,
  PAGE_KEYS,
};
