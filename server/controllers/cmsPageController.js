const mongoose = require('mongoose');
const CmsPage = require('../models/CmsPage');
const { normalizeContentBlocks, dedupeEyebrowTitle } = require('../lib/cms/contentBlockSchema');
const { saveRevision, listRevisions } = require('../lib/cms/revisions');
const { isCmsBlocksPagesEnabled } = require('../lib/cms/featureFlags');

const ALLOWED_TEMPLATES = new Set(['blank', 'marketing', 'legal']);

const makeSlug = (value = '') =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

const ensureUniqueSlug = async (baseSlug, { excludeId } = {}) => {
  const normalizedBase = makeSlug(baseSlug) || 'page';
  let candidate = normalizedBase;
  let counter = 2;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    // eslint-disable-next-line no-await-in-loop
    const exists = await CmsPage.exists(query);
    if (!exists) return candidate;
    candidate = `${normalizedBase}-${counter}`;
    counter += 1;
  }
};

const normalizeSeo = (value = {}) => ({
  title: String(value?.title || '').trim().slice(0, 200),
  description: String(value?.description || '').trim().slice(0, 320),
  keywords: String(value?.keywords || '').trim().slice(0, 500),
  ogImage: String(value?.ogImage || '').trim().slice(0, 500),
  canonicalUrl: String(value?.canonicalUrl || '').trim().slice(0, 500),
  noindex: Boolean(value?.noindex),
});

const normalizeVersion = (value = {}) => ({
  blocks: normalizeContentBlocks(value?.blocks).map(dedupeEyebrowTitle),
  seo: normalizeSeo(value?.seo),
});

const serializeAdmin = (doc) => {
  const raw = doc?.toObject ? doc.toObject({ versionKey: false }) : { ...(doc || {}) };
  return {
    _id: raw._id,
    slug: raw.slug,
    key: raw.key || '',
    label: raw.label,
    status: raw.status || 'draft',
    template: ALLOWED_TEMPLATES.has(raw.template) ? raw.template : 'blank',
    draft: normalizeVersion(raw.draft || {}),
    published: raw.published ? normalizeVersion(raw.published) : null,
    draftUpdatedAt: raw.draftUpdatedAt || null,
    publishedAt: raw.publishedAt || null,
    revisionCount: Array.isArray(raw.revisions) ? raw.revisions.length : 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
};

const serializePublic = (doc) => {
  const admin = serializeAdmin(doc);
  const content = admin.status === 'published' && admin.published ? admin.published : null;
  return {
    slug: admin.slug,
    key: admin.key,
    label: admin.label,
    template: admin.template,
    status: content ? 'published' : 'not-published',
    blocks: content ? content.blocks : [],
    seo: content ? content.seo : {},
    publishedAt: admin.publishedAt,
  };
};

const listCmsPages = async (_req, res, next) => {
  try {
    const pages = await CmsPage.find().sort({ updatedAt: -1 }).lean();
    return res.status(200).json({ data: pages.map(serializeAdmin) });
  } catch (error) {
    return next(error);
  }
};

const getCmsPage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { $or: [{ _id: id }, { slug: id }] } : { slug: id };
    const page = await CmsPage.findOne(query).lean();
    if (!page) return next({ statusCode: 404, message: 'Page not found', errors: [] });
    return res.status(200).json({ data: serializeAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

const createCmsPage = async (req, res, next) => {
  try {
    const label = String(req.body?.label || '').trim().slice(0, 120);
    if (!label) return next({ statusCode: 400, message: 'Label is required', errors: [] });

    const template = ALLOWED_TEMPLATES.has(req.body?.template) ? req.body.template : 'blank';
    const key = String(req.body?.key || '').trim().slice(0, 80);
    const slug = await ensureUniqueSlug(String(req.body?.slug || label).slice(0, 120));
    const draft = normalizeVersion(req.body?.draft || {});

    const page = await CmsPage.create({
      slug,
      key,
      label,
      template,
      status: 'draft',
      draft,
      draftUpdatedAt: new Date(),
    });

    return res.status(201).json({ message: 'Page created', data: serializeAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

const updateCmsPage = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next({ statusCode: 400, message: 'Invalid page id', errors: [] });
    }
    const page = await CmsPage.findById(id);
    if (!page) return next({ statusCode: 404, message: 'Page not found', errors: [] });

    const body = req.body || {};
    if (body.label !== undefined) page.label = String(body.label || '').trim() || page.label;
    if (body.template !== undefined && ALLOWED_TEMPLATES.has(body.template)) page.template = body.template;
    if (body.key !== undefined) page.key = String(body.key || '').trim().slice(0, 80);
    if (body.slug !== undefined && body.slug) {
      page.slug = await ensureUniqueSlug(body.slug, { excludeId: page._id });
    }
    if (body.draft !== undefined) {
      page.draft = normalizeVersion(body.draft);
      page.draftUpdatedAt = new Date();
    }
    if (body.status === 'archived') {
      page.status = 'archived';
    } else if (body.status === 'draft' && page.status === 'archived') {
      page.status = page.published ? 'published' : 'draft';
    }

    await page.save();
    return res.status(200).json({ message: 'Page saved', data: serializeAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

const publishCmsPage = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next({ statusCode: 400, message: 'Invalid page id', errors: [] });
    }
    const page = await CmsPage.findById(id);
    if (!page) return next({ statusCode: 404, message: 'Page not found', errors: [] });

    const draft = req.body?.draft !== undefined ? normalizeVersion(req.body.draft) : normalizeVersion(page.draft || {});
    const now = new Date();

    if (page.published) {
      await saveRevision({
        targetType: 'cmsPage',
        targetId: page._id,
        snapshot: { blocks: page.published.blocks, seo: page.published.seo, publishedAt: page.publishedAt },
        actor: req.user?._id || null,
        note: 'Auto-saved before publish',
      });
    }

    page.draft = draft;
    page.published = draft;
    page.draftUpdatedAt = now;
    page.publishedAt = now;
    page.status = 'published';
    await page.save();

    return res.status(200).json({ message: 'Page published', data: serializeAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

const archiveCmsPage = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next({ statusCode: 400, message: 'Invalid page id', errors: [] });
    }
    const page = await CmsPage.findByIdAndUpdate(id, { $set: { status: 'archived' } }, { returnDocument: 'after' });
    if (!page) return next({ statusCode: 404, message: 'Page not found', errors: [] });
    return res.status(200).json({ message: 'Page archived', data: serializeAdmin(page) });
  } catch (error) {
    return next(error);
  }
};

const deleteCmsPage = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next({ statusCode: 400, message: 'Invalid page id', errors: [] });
    }
    const page = await CmsPage.findByIdAndDelete(id);
    if (!page) return next({ statusCode: 404, message: 'Page not found', errors: [] });
    return res.status(200).json({ message: 'Page deleted' });
  } catch (error) {
    return next(error);
  }
};

/** GET /admin/cms-pages/:id/revisions — recent publish snapshots. */
const listCmsPageRevisions = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next({ statusCode: 400, message: 'Invalid page id', errors: [] });
    }
    const revisions = await listRevisions({ targetType: 'cmsPage', targetId: id, limit: 30 });
    return res.status(200).json({ data: revisions });
  } catch (error) {
    return next(error);
  }
};

/** Public — published content only. 404s (or legacy fallback) when the CMS pages flag is off. */
const getPublicCmsPage = async (req, res, next) => {
  try {
    if (!isCmsBlocksPagesEnabled()) {
      return next({ statusCode: 404, message: 'Page not found', errors: [] });
    }
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const page = await CmsPage.findOne({ slug }).lean();
    if (!page || page.status !== 'published' || !page.published) {
      return next({ statusCode: 404, message: 'Page not found', errors: [] });
    }
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.status(200).json({ data: serializePublic(page) });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listCmsPages,
  getCmsPage,
  createCmsPage,
  updateCmsPage,
  publishCmsPage,
  archiveCmsPage,
  deleteCmsPage,
  getPublicCmsPage,
  listCmsPageRevisions,
  serializeAdmin,
  serializePublic,
};
