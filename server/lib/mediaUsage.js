/**
 * Soft reference check — find where a media URL appears in site content.
 * Used before delete to warn admins (does not block without force).
 */

const SiteSettings = require('../models/SiteSettings');
const Project = require('../models/Project');
const HomeHeroSlide = require('../models/HomeHeroSlide');

function pushRef(list, source, label, id) {
  list.push({ source, label, id: id ? String(id) : undefined });
}

async function findMediaUsage(fileUrl) {
  const url = String(fileUrl || '').trim();
  if (!url) return [];

  const refs = [];

  const settings = await SiteSettings.findById('singleton').lean();
  if (settings) {
    if (settings.logoUrl === url) pushRef(refs, 'settings', 'Site logo');
    if (settings.branding?.logoUrl === url) pushRef(refs, 'settings', 'Branding logo');
    if (settings.branding?.darkLogoUrl === url) pushRef(refs, 'settings', 'Dark logo');
    if (settings.branding?.faviconUrl === url) pushRef(refs, 'settings', 'Favicon');
    if (settings.branding?.defaultSeoImageUrl === url) pushRef(refs, 'settings', 'Default SEO image');
    const banners = Array.isArray(settings.homeHeroBanners) ? settings.homeHeroBanners : [];
    banners.forEach((b, i) => {
      if (b?.url === url) pushRef(refs, 'settings', `Homepage hero banner #${i + 1}`);
    });
  }

  const slides = await HomeHeroSlide.find({
    $or: [{ desktopImageUrl: url }, { mobileImageUrl: url }],
  })
    .select('_id heading desktopImageUrl mobileImageUrl')
    .lean()
    .limit(20);
  slides.forEach((s) => {
    pushRef(refs, 'hero-slide', s.heading || 'Hero slide', s._id);
  });

  const projects = await Project.find({
    $or: [
      { image: url },
      { brochureUrl: url },
      { costSheetUrl: url },
      { gallery: url },
      { images: url },
      { 'unitConfigs.floorPlanUrl': url },
    ],
  })
    .select('_id name image brochureUrl costSheetUrl gallery')
    .lean()
    .limit(30);

  projects.forEach((p) => {
    const bits = [];
    if (p.image === url) bits.push('cover');
    if (p.brochureUrl === url) bits.push('brochure');
    if (p.costSheetUrl === url) bits.push('cost sheet');
    if (Array.isArray(p.gallery) && p.gallery.includes(url)) bits.push('gallery');
    pushRef(refs, 'project', `${p.name || 'Project'}${bits.length ? ` (${bits.join(', ')})` : ''}`, p._id);
  });

  // Blog / SEO — best-effort if models exist
  try {
    const BlogPost = require('../models/BlogPost');
    const blogs = await BlogPost.find({ featuredImage: url })
      .select('_id title slug')
      .lean()
      .limit(20);
    blogs.forEach((b) => pushRef(refs, 'blog', b.title || b.slug || 'Blog post', b._id));
  } catch {
    // ignore
  }

  return refs;
}

module.exports = { findMediaUsage };
