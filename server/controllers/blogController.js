const BlogPost = require('../models/BlogPost');
const { buildDefaultBlogPosts } = require('../lib/defaultBlogPosts');
const { formatMetaTitle } = require('../lib/formatMetaTitle');
const { normalizeContentBlocks, dedupeEyebrowTitle } = require('../lib/cms/contentBlockSchema');

const SITE = String(process.env.SITE_URL || 'https://propzrealty.in').replace(/\/+$/, '');

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

const toPublicPost = (doc, { includeContent = false } = {}) => {
  if (!doc) return null;
  const row = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const base = {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    seoTitle: formatMetaTitle(row.seoTitle || row.title),
    seoDescription: row.seoDescription || row.excerpt,
    seoKeywords: row.seoKeywords || '',
    featuredImage: row.featuredImage || '',
    author: row.author || 'Sumit K',
    expertTitle: row.expertTitle || 'Founder & CEO, Propz Realty',
    projectSlug: row.projectSlug || '',
    projectUrl: row.projectUrl || '',
    isPublished: Boolean(row.isPublished),
    publishedAt: row.publishedAt || row.createdAt,
    sortOrder: Number(row.sortOrder) || 0,
    bodyMode: row.bodyMode === 'blocks' ? 'blocks' : 'markdown',
    updatedAt: row.updatedAt,
  };
  if (includeContent) {
    return { ...base, content: row.content || '', bodyBlocks: Array.isArray(row.bodyBlocks) ? row.bodyBlocks : [] };
  }
  return base;
};

const normalizePayload = (body = {}) => {
  const slug = slugify(body.slug);
  if (!slug) {
    const err = new Error('Slug is required');
    err.statusCode = 400;
    throw err;
  }
  const title = String(body.title || '').trim();
  const excerpt = String(body.excerpt || '').trim();
  const content = String(body.content || '').trim();
  if (!title || !excerpt || !content) {
    const err = new Error('Title, excerpt, and content are required');
    err.statusCode = 400;
    throw err;
  }
  return {
    slug,
    title,
    excerpt,
    content,
    seoTitle: formatMetaTitle(String(body.seoTitle || title).trim()),
    seoDescription: String(body.seoDescription || excerpt).trim(),
    seoKeywords: String(body.seoKeywords || '').trim(),
    featuredImage: String(body.featuredImage || '').trim(),
    author: String(body.author || 'Sumit K').trim(),
    expertTitle: String(body.expertTitle || 'Founder & CEO, Propz Realty').trim(),
    projectSlug: body.projectSlug ? slugify(body.projectSlug) : '',
    projectUrl: String(body.projectUrl || '').trim(),
    isPublished: body.isPublished !== false,
    publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
    sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
    bodyMode: body.bodyMode === 'blocks' ? 'blocks' : 'markdown',
    bodyBlocks: body.bodyBlocks !== undefined ? normalizeContentBlocks(body.bodyBlocks).map(dedupeEyebrowTitle) : [],
  };
};

exports.getPublicBlogPosts = async (_req, res, next) => {
  try {
    const posts = await BlogPost.find({ isPublished: true })
      .sort({ sortOrder: 1, publishedAt: -1 })
      .select('-content')
      .lean();
    return res.status(200).json({ data: posts.map((p) => toPublicPost(p)) });
  } catch (error) {
    return next(error);
  }
};

exports.getPublicBlogPostBySlug = async (req, res, next) => {
  try {
    const slug = slugify(req.params.slug);
    const post = await BlogPost.findOne({ slug, isPublished: true }).lean();
    if (!post) return res.status(404).json({ message: 'Blog post not found' });
    return res.status(200).json({ data: toPublicPost(post, { includeContent: true }) });
  } catch (error) {
    return next(error);
  }
};

exports.getAdminBlogPosts = async (_req, res, next) => {
  try {
    const posts = await BlogPost.find().sort({ sortOrder: 1, publishedAt: -1 }).lean();
    return res.status(200).json({ data: posts.map((p) => toPublicPost(p, { includeContent: true })) });
  } catch (error) {
    return next(error);
  }
};

exports.createBlogPost = async (req, res, next) => {
  try {
    const payload = normalizePayload(req.body);
    if (!payload.projectUrl && payload.projectSlug) {
      payload.projectUrl = `${SITE}/projects/whitefield/${payload.projectSlug}`;
    }
    const existing = await BlogPost.findOne({ slug: payload.slug }).lean();
    if (existing) return res.status(409).json({ message: 'Blog slug already exists' });
    const created = await BlogPost.create(payload);
    return res.status(201).json({ message: 'Blog created', data: toPublicPost(created, { includeContent: true }) });
  } catch (error) {
    return next(error);
  }
};

exports.updateBlogPost = async (req, res, next) => {
  try {
    const slug = slugify(req.params.slug);
    const payload = normalizePayload({ ...req.body, slug: req.body.slug || slug });
    if (!payload.projectUrl && payload.projectSlug) {
      payload.projectUrl = `${SITE}/projects/whitefield/${payload.projectSlug}`;
    }
    const updated = await BlogPost.findOneAndUpdate({ slug }, { $set: payload }, { returnDocument: 'after' }).lean();
    if (!updated) return res.status(404).json({ message: 'Blog post not found' });
    return res.status(200).json({ message: 'Blog updated', data: toPublicPost(updated, { includeContent: true }) });
  } catch (error) {
    return next(error);
  }
};

exports.deleteBlogPost = async (req, res, next) => {
  try {
    const slug = slugify(req.params.slug);
    const deleted = await BlogPost.findOneAndDelete({ slug }).lean();
    if (!deleted) return res.status(404).json({ message: 'Blog post not found' });
    return res.status(200).json({ message: 'Blog deleted' });
  } catch (error) {
    return next(error);
  }
};

exports.seedDefaultBlogPosts = async (_req, res, next) => {
  try {
    const defaults = buildDefaultBlogPosts();
    let created = 0;
    let updated = 0;
    for (const entry of defaults) {
      const existing = await BlogPost.findOne({ slug: entry.slug });
      if (existing) {
        Object.assign(existing, entry);
        await existing.save();
        updated += 1;
      } else {
        await BlogPost.create(entry);
        created += 1;
      }
    }
    return res.status(200).json({ message: 'Default blogs seeded', created, updated, total: defaults.length });
  } catch (error) {
    return next(error);
  }
};
