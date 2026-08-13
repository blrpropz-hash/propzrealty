const express = require('express');
const Project = require('../models/Project');
const BlogPost = require('../models/BlogPost');
const { buildLlmsTxtFromDb } = require('../lib/buildLlmsTxt');
const { getNonEmptySeoListings, slugify } = require('../lib/seoListingInventory');

const router = express.Router();

const SITE_ORIGIN = String(process.env.SITE_URL || 'https://propzrealty.in').replace(/\/+$/, '');

const xmlEscape = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const toIsoDate = (value) => {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return d.toISOString();
};

router.get('/sitemap.xml', async (_req, res) => {
  try {
    const staticUrls = [
      `${SITE_ORIGIN}/`,
      `${SITE_ORIGIN}/projects`,
      `${SITE_ORIGIN}/sitemap`,
      `${SITE_ORIGIN}/disclaimer`,
      `${SITE_ORIGIN}/privacy-policy`,
      `${SITE_ORIGIN}/why-propz`,
      `${SITE_ORIGIN}/about`,
      `${SITE_ORIGIN}/developers`,
      `${SITE_ORIGIN}/blog`,
      `${SITE_ORIGIN}/llms.txt`,
    ];

    const projects = await Project.find({
      isPublished: true,
      approvalStatus: { $ne: 'rejected' },
    })
      .select('slug name area updatedAt createdAt')
      .lean();

    const projectUrls = projects
      .map((project) => {
        const slug = slugify(project.slug) || slugify(project.name) || String(project._id || '').trim();
        if (!slug) return null;
        const areaSlug = slugify(project.area);
        return {
          loc: areaSlug
            ? `${SITE_ORIGIN}/projects/${encodeURIComponent(areaSlug)}/${encodeURIComponent(slug)}`
            : `${SITE_ORIGIN}/projects/${encodeURIComponent(slug)}`,
          lastmod: toIsoDate(project.updatedAt || project.createdAt),
        };
      })
      .filter(Boolean);

    // Category pages with zero matching projects are omitted
    const nonEmptyListings = await getNonEmptySeoListings();
    const seoListingUrls = nonEmptyListings
      .map((entry) => {
        const url = String(entry.canonicalUrl || '').trim();
        if (url.startsWith('http')) return url;
        if (entry.slug) return `${SITE_ORIGIN}/${entry.slug}`;
        return '';
      })
      .filter(Boolean);

    const blogPosts = await BlogPost.find({ isPublished: true }).select('slug updatedAt publishedAt').lean();
    const blogUrls = blogPosts.map((post) => ({
      loc: `${SITE_ORIGIN}/blog/${encodeURIComponent(post.slug)}`,
      lastmod: toIsoDate(post.updatedAt || post.publishedAt),
    }));
    const nowIso = new Date().toISOString();
    const staticXml = staticUrls
      .map(
        (loc) =>
          `<url><loc>${xmlEscape(loc)}</loc><lastmod>${nowIso}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
      )
      .join('');

    const seoListingXml = seoListingUrls
      .map(
        (loc) =>
          `<url><loc>${xmlEscape(loc)}</loc><lastmod>${nowIso}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>`,
      )
      .join('');

    const projectXml = projectUrls
      .map(
        (entry) =>
          `<url><loc>${xmlEscape(entry.loc)}</loc><lastmod>${entry.lastmod}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      )
      .join('');

    const blogXml = blogUrls
      .map(
        (entry) =>
          `<url><loc>${xmlEscape(entry.loc)}</loc><lastmod>${entry.lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.82</priority></url>`,
      )
      .join('');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticXml}${seoListingXml}${blogXml}${projectXml}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).send(xml);
  } catch (error) {
    const nowIso = new Date().toISOString();
    const fallbackXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${xmlEscape(`${SITE_ORIGIN}/`)}</loc><lastmod>${nowIso}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>
</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.status(200).send(fallbackXml);
  }
});

router.get('/llms.txt', async (_req, res) => {
  try {
    const body = await buildLlmsTxtFromDb({ siteOrigin: SITE_ORIGIN });
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).send(body);
  } catch (error) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.status(200).send(
      `# Propz Realty\n\n> ${SITE_ORIGIN} — llms.txt temporarily unavailable. See ${SITE_ORIGIN}/sitemap.xml\n`,
    );
  }
});

module.exports = router;
