const express = require('express');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const { formatMetaTitle } = require('../lib/formatMetaTitle');

const router = express.Router();

// Public URL of the frontend site (for meta og:url and meta-refresh redirects)
const SITE_URL = (process.env.SITE_URL || 'https://propzrealty.in').replace(/\/+$/, '');
// Public URL of this API (for resolving relative /uploads/ image paths)
const API_URL = (process.env.API_URL || 'https://api.propzrealty.in').replace(/\/+$/, '');

const DEFAULT_OG_IMAGE = `${SITE_URL}/propz-preview.jpg`;

/** Prevent </script> breakout when project copy is embedded in JSON-LD. */
function safeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028|\u2029/g, '');
}
const PUBLISHED_FILTER = [
  { $or: [{ approvalStatus: 'approved' }, { approvalStatus: { $exists: false } }] },
  { $or: [{ isPublished: true }, { isPublished: { $exists: false } }] },
];

/** Make any image path into an absolute https URL (must match client `toAbsoluteOgImageUrl`). */
function toAbsoluteImageUrl(path) {
  if (!path || typeof path !== 'string') return DEFAULT_OG_IMAGE;
  const p = path.trim();
  if (!p) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(p)) return p;
  const site = SITE_URL.replace(/\/+$/, '');
  const api = API_URL.replace(/\/+$/, '');
  if (p.startsWith('/uploads')) return `${api}${p}`;
  if (p.startsWith('/static/')) return `${site}${p}`;
  if (p.startsWith('static/')) return `${site}/${p}`;
  if (p.startsWith('/')) return `${site}${p}`;
  return `${site}/static/projects/${p}`;
}

/** Same as public project hero: `image`, then `images[0]`, then `gallery[0]` (see client `pickProjectOgImageSource`). */
function pickProjectOgImage(project) {
  if (!project) return '';
  const tryVal = (v) => (v != null && String(v).trim() ? String(v).trim() : '');
  const fromImage = tryVal(project.image);
  if (fromImage) return fromImage;
  const fromImages = Array.isArray(project.images) ? tryVal(project.images[0]) : '';
  if (fromImages) return fromImages;
  const fromGallery = Array.isArray(project.gallery) ? tryVal(project.gallery[0]) : '';
  return fromGallery || '';
}

/** HTML-escape a value for safe insertion into HTML attributes and text. */
function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * GET /og/projects/:slug
 *
 * Called by social media crawlers (WhatsApp, Facebook, Twitter/X, LinkedIn, Telegram).
 * Returns a minimal HTML page that contains all Open Graph / Twitter Card meta tags
 * for the requested project, plus a <meta http-equiv="refresh"> that immediately
 * redirects human visitors back to the real SPA page.
 *
 * The Apache .htaccess (or Nginx rewrite) on the frontend host forwards only bot
 * User-Agents here; regular browsers continue to receive the React SPA.
 */
router.get('/projects/:slug', async (req, res) => {
  const { slug } = req.params;

  // Allow bots from any origin — this is a public HTML endpoint, not an API.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  let project = null;
  try {
    const query = mongoose.Types.ObjectId.isValid(slug)
      ? { $or: [{ _id: slug }, { slug }] }
      : { slug };

    project = await Project.findOne({
      ...query,
      $and: PUBLISHED_FILTER,
    })
      .select(
        'name slug location builder developer area type priceRange description seoTitle seoDescription seoKeywords image images gallery imageAlt',
      )
      .lean();
  } catch (err) {
    // DB error → fall through with null project (serve generic tags)
  }

  const projectSlug = project?.slug || slug;
  const projectUrl = `${SITE_URL}/projects/${esc(projectSlug)}`;

  const title = project
    ? esc(
        project.seoTitle
          ? formatMetaTitle(project.seoTitle)
          : formatMetaTitle(`${project.name} in ${project.location || 'Bengaluru'}`),
      )
    : formatMetaTitle('Premium Real Estate in Bengaluru');

  const developerName = project?.builder || project?.developer || 'leading developers';
  const description = project
    ? esc(
        project.seoDescription ||
          project.description ||
          `Explore ${project.name} by ${developerName} in ${project.location || 'Bengaluru'}. ${
            project.type ? `${project.type} project` : 'Premium project'
          }${project.priceRange ? ` starting from ${project.priceRange}` : ''}. Book a free site visit today.`,
      )
    : 'Discover premium apartments, villas, and plots from top developers across Bengaluru. Browse projects, request brochures, and book site visits.';

  // Use one consistent share image for all links.
  const ogImage = DEFAULT_OG_IMAGE;

  const keywords = project
    ? [project.name, project.location, project.area, project.type, 'Bengaluru real estate', 'site visit', 'Propz Realty']
        .filter(Boolean)
        .join(', ')
    : 'Propz Realty, Bengaluru real estate, apartments, villas, plots, site visit';

  // JSON-LD structured data (RealEstateListing)
  const jsonLd = project
    ? safeJsonLd({
        '@context': 'https://schema.org',
        '@type': 'RealEstateListing',
        name: String(project.name || '').slice(0, 500),
        description: String(project.seoDescription || project.description || '').slice(0, 2000),
        url: projectUrl,
        image: ogImage,
        address: {
          '@type': 'PostalAddress',
          addressLocality: project.location || project.area || 'Bengaluru',
          addressRegion: 'Karnataka',
          addressCountry: 'IN',
        },
        ...(project.priceRange ? { offers: { '@type': 'Offer', price: project.priceRange, priceCurrency: 'INR' } } : {}),
      })
    : '{}';

  return res.send(`<!DOCTYPE html>
<html lang="en" prefix="og: https://ogp.me/ns#">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/png" href="${esc(`${SITE_URL}/favicon.png`)}" />

  <!-- Immediately redirect human visitors to the real SPA page -->
  <meta http-equiv="refresh" content="0;url=${projectUrl}" />
  <link rel="canonical" href="${projectUrl}" />

  <!-- Do not index this redirect page; only the real SPA page should be indexed -->
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />

  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta name="keywords" content="${esc(keywords)}" />

  <!-- Open Graph (Facebook, WhatsApp, Telegram, LinkedIn, Discord, Slack) -->
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Propz Realty" />
  <meta property="og:url" content="${projectUrl}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${esc(ogImage)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${project ? esc(project.imageAlt || project.name) : 'Propz Realty'}" />
  <meta property="og:locale" content="en_IN" />

  <!-- Twitter / X Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@PropzRealty" />
  <meta name="twitter:url" content="${projectUrl}" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${esc(ogImage)}" />
  <meta name="twitter:image:alt" content="${project ? esc(project.imageAlt || project.name) : 'Propz Realty'}" />

  <!-- JSON-LD Structured Data -->
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  <p>Redirecting to <a href="${projectUrl}">${project ? esc(project.name) : 'Propz Realty'}</a>&hellip;</p>
</body>
</html>`);
});

module.exports = router;
