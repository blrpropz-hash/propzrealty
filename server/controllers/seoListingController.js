const SeoListing = require('../models/SeoListing');
const { buildDefaultSeoListings } = require('../lib/defaultSeoListings');
const { formatMetaTitle } = require('../lib/formatMetaTitle');
const {
  getNonEmptySeoListings,
  listingHasMatchingProjects,
  loadPublishedProjectsForInventory,
  slugify,
} = require('../lib/seoListingInventory');

const SITE = String(process.env.SITE_URL || 'https://propzrealty.in').replace(/\/+$/, '');

const toPublicListing = (doc, { formatTitle = false } = {}) => {
  if (!doc) return null;
  const row = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const title = formatTitle ? formatMetaTitle(row.title) : row.title;
  return {
    slug: row.slug,
    bhk: row.bhk ?? null,
    propertyType: row.propertyType,
    areaSlug: row.areaSlug ?? null,
    areaLabel: row.areaLabel ?? null,
    title,
    description: row.description,
    h1: row.h1,
    intro: row.intro,
    canonicalUrl: row.canonicalUrl || `${SITE}/${row.slug}`,
    seoKeywords: row.seoKeywords || '',
    featured: Boolean(row.featured),
    isPublished: Boolean(row.isPublished),
    sortOrder: Number(row.sortOrder) || 0,
    updatedAt: row.updatedAt,
  };
};

const normalizePayload = (body = {}) => {
  const {
    assertNoUnknownKeys,
    SEO_ALLOWED_KEYS,
    clampSeoPayloadFields,
  } = require('../utils/adminRequestValidation');
  const gate = assertNoUnknownKeys(body, SEO_ALLOWED_KEYS);
  if (!gate.ok) {
    const err = new Error(gate.errors[0] || 'Validation failed');
    err.statusCode = 400;
    err.errors = gate.errors;
    throw err;
  }

  const slug = slugify(body.slug);
  if (!slug) {
    const err = new Error('Slug is required');
    err.statusCode = 400;
    throw err;
  }

  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const h1 = String(body.h1 || title).trim();
  const intro = String(body.intro || description).trim();

  if (!title || !description || !h1 || !intro) {
    const err = new Error('Title, description, H1, and intro are required');
    err.statusCode = 400;
    throw err;
  }

  return clampSeoPayloadFields({
    slug,
    bhk: body.bhk ? String(body.bhk).trim() : null,
    propertyType: String(body.propertyType || 'apartment').trim(),
    areaSlug: body.areaSlug ? slugify(body.areaSlug) : null,
    areaLabel: body.areaLabel ? String(body.areaLabel).trim() : null,
    title: formatMetaTitle(title),
    description,
    h1,
    intro,
    canonicalUrl: String(body.canonicalUrl || `${SITE}/${slug}`).trim(),
    seoKeywords: String(body.seoKeywords || '').trim(),
    isPublished: body.isPublished !== false,
    featured: Boolean(body.featured),
    sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
  });
};

exports.getPublicSeoListings = async (_req, res, next) => {
  try {
    const listings = await getNonEmptySeoListings();
    return res.status(200).json({
      data: listings.map((row) => toPublicListing(row, { formatTitle: true })),
    });
  } catch (error) {
    return next(error);
  }
};

exports.getPublicSeoListingBySlug = async (req, res, next) => {
  try {
    const slug = slugify(req.params.slug);
    if (!slug) {
      return res.status(404).json({ message: 'SEO page not found' });
    }
    const listing = await SeoListing.findOne({ slug, isPublished: true }).lean();
    if (!listing) {
      return res.status(404).json({ message: 'SEO page not found' });
    }
    const projects = await loadPublishedProjectsForInventory();
    if (!listingHasMatchingProjects(listing, projects)) {
      return res.status(404).json({ message: 'SEO page not found' });
    }
    return res.status(200).json({ data: toPublicListing(listing, { formatTitle: true }) });
  } catch (error) {
    return next(error);
  }
};

exports.getAdminSeoListings = async (_req, res, next) => {
  try {
    const listings = await SeoListing.find().sort({ sortOrder: 1, slug: 1 }).lean();
    return res.status(200).json({ data: listings.map(toPublicListing) });
  } catch (error) {
    return next(error);
  }
};

exports.getAdminSeoListingBySlug = async (req, res, next) => {
  try {
    const slug = slugify(req.params.slug);
    const listing = await SeoListing.findOne({ slug }).lean();
    if (!listing) {
      return res.status(404).json({ message: 'SEO page not found' });
    }
    return res.status(200).json({ data: toPublicListing(listing) });
  } catch (error) {
    return next(error);
  }
};

exports.createSeoListing = async (req, res, next) => {
  try {
    const payload = normalizePayload(req.body);
    const existing = await SeoListing.findOne({ slug: payload.slug }).lean();
    if (existing) {
      return res.status(409).json({ message: 'A page with this slug already exists' });
    }
    const created = await SeoListing.create(payload);
    return res.status(201).json({ message: 'SEO page created', data: toPublicListing(created) });
  } catch (error) {
    return next(error);
  }
};

exports.updateSeoListing = async (req, res, next) => {
  try {
    const slug = slugify(req.params.slug);
    const payload = normalizePayload({ ...req.body, slug: req.body.slug || slug });
    const updated = await SeoListing.findOneAndUpdate(
      { slug },
      { $set: payload },
      { returnDocument: 'after', runValidators: true },
    ).lean();
    if (!updated) {
      return res.status(404).json({ message: 'SEO page not found' });
    }
    return res.status(200).json({ message: 'SEO page updated', data: toPublicListing(updated) });
  } catch (error) {
    return next(error);
  }
};

exports.deleteSeoListing = async (req, res, next) => {
  try {
    const slug = slugify(req.params.slug);
    const deleted = await SeoListing.findOneAndDelete({ slug }).lean();
    if (!deleted) {
      return res.status(404).json({ message: 'SEO page not found' });
    }
    return res.status(200).json({ message: 'SEO page deleted' });
  } catch (error) {
    return next(error);
  }
};

/** Upsert default 92 SEO pages — safe to run multiple times. */
exports.seedDefaultSeoListings = async (_req, res, next) => {
  try {
    const defaults = buildDefaultSeoListings();
    let created = 0;
    let updated = 0;

    for (const entry of defaults) {
      const existing = await SeoListing.findOne({ slug: entry.slug });
      if (existing) {
        existing.title = entry.title;
        existing.description = entry.description;
        existing.h1 = entry.h1;
        existing.intro = entry.intro;
        existing.canonicalUrl = entry.canonicalUrl;
        existing.bhk = entry.bhk;
        existing.propertyType = entry.propertyType;
        existing.areaSlug = entry.areaSlug;
        existing.areaLabel = entry.areaLabel;
        existing.featured = entry.featured;
        existing.sortOrder = entry.sortOrder;
        if (entry.seoKeywords) existing.seoKeywords = entry.seoKeywords;
        if (existing.isPublished === undefined) existing.isPublished = true;
        await existing.save();
        updated += 1;
      } else {
        await SeoListing.create(entry);
        created += 1;
      }
    }

    return res.status(200).json({
      message: 'Default SEO pages seeded',
      created,
      updated,
      total: defaults.length,
    });
  } catch (error) {
    return next(error);
  }
};

exports.exportSeoListingsJson = async (_req, res, next) => {
  try {
    const listings = await SeoListing.find({ isPublished: true })
      .sort({ sortOrder: 1, slug: 1 })
      .lean();
    const data = listings.map((row) => {
      const pub = toPublicListing(row);
      return {
        slug: pub.slug,
        bhk: pub.bhk,
        propertyType: pub.propertyType,
        areaSlug: pub.areaSlug,
        areaLabel: pub.areaLabel,
        title: pub.title,
        description: pub.description,
        h1: pub.h1,
        intro: pub.intro,
        canonicalUrl: pub.canonicalUrl,
        featured: pub.featured,
      };
    });
    return res.status(200).json({ data });
  } catch (error) {
    return next(error);
  }
};
