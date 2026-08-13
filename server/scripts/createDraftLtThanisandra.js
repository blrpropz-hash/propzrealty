/**
 * Create/update L&T Realty Thanisandra from Google Doc as DRAFT.
 * Usage (from server/): node scripts/createDraftLtThanisandra.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');
const { formatMetaTitle } = require('../lib/formatMetaTitle');
const { mergeProjectFaqsForImport } = require('../lib/mergeProjectFaqs');

function fixSpacing(text) {
  return String(text || '')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\*{3,}/g, '**')
    .replace(/\*\*\s+/g, '**')
    .replace(/\s+\*\*/g, '**')
    .replace(/\*\*\s*\*\*/g, '**')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanBody(text) {
  return String(text || '')
    .split('\n')
    .map((line) => fixSpacing(line))
    .filter((line) => line && !/^\*+$/.test(line) && line !== '---')
    .join('\n\n');
}

function cleanSection(section = {}) {
  return {
    title: fixSpacing(section.title || ''),
    lead: fixSpacing(section.lead || ''),
    body: cleanBody(section.body || ''),
    intro: fixSpacing(section.intro || ''),
  };
}

function normalizeFaqs(faqs) {
  return (faqs || [])
    .map((row) => ({
      question: fixSpacing(row.question || '').replace(/^(?:FAQ\s*)?\d+[.:]\s*/i, ''),
      answer: cleanBody(row.answer || ''),
    }))
    .filter((row) => row.question && row.answer);
}

function filterSeoKeywords(keywords) {
  const skip = /^(slug|meta|configuration|saleable|price|amenities|location|about|faq|expert|possession|floor plans)/i;
  return [...new Set((keywords || []).map((k) => fixSpacing(k)).filter(Boolean))]
    .filter((k) => k.length >= 8 && k.length <= 120 && !skip.test(k) && !k.endsWith(':'))
    .slice(0, 16);
}

const CFG = {
  name: 'L&T Thanisandra',
  lookupNames: [/l\s*&\s*t\s*thanisandra/i, /lt\s*realty\s*thanisandra/i, /thanisandra.*l\s*&\s*t/i],
  lookupSlugs: [
    'lt-thanisandra',
    'lnt-thanisandra',
    'lt-realty-thanisandra',
    'lt-realty-thanisandra-3bhk-4bhk-apartments-near-chokkanahalli-lake-north-bangalore',
  ],
  docUrl: 'https://docs.google.com/document/d/1k8wd-ecTAZodHtZejBg6n-BdYPtUVUUokQ27H-1rfAI/edit',
  slug: 'lt-realty-thanisandra-3bhk-4bhk-apartments-near-chokkanahalli-lake-north-bangalore',
  location: '3JMH+RJP, Thirumenahalli, Chokkanahalli, Bengaluru, Karnataka 560064',
  locationLink: 'https://www.google.com/maps?q=13.084671089490108,77.62906736771548',
  latitude: 13.084671089490108,
  longitude: 77.62906736771548,
  area: 'Thanisandra',
  builder: 'L&T Realty',
  developer: 'L&T Realty',
  type: 'apartment',
  status: 'New Launch',
  priceRange: '₹3.00 Cr onwards',
  sizes: '3 & 4 BHK',
  units: '8 towers · 12 acres · 60% open space',
  possession: 'December 2030',
  rera: 'RERA number to be updated once available',
  heroTitle:
    'L&T Thanisandra by L&T Realty near Chokkanahalli Lake North Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
  seoTitleFallback: '3 and 4 BHK Apartments for sale near Thanisandra Lake | L&T Realty',
  seoDescFallback:
    "L&T Realty's new launch in Thanisandra – 3 and 4 BHK apartments for sale near Thanisandra Lake, Chokkanahalli Lake, Bangalore. 12 acres, 8 towers, 40+ amenities, possession Dec 2030. Book a site visit with Propz Realty!",
  amenities: [
    '40+ Amenities',
    'Large Clubhouse',
    'Swimming Pool',
    'Gymnasium',
    'Jogging Track',
    'Sports Courts',
    'Cricket Pitch',
    'Badminton Court',
    'Squash Court',
    'Cycling Track',
    'Amphitheatre',
    'Kids Play Area',
    'Business Centre',
    '24x7 Security',
  ],
  unitConfigs: [
    { type: '3 BHK', size: '1,600–1,700 sq ft', price: '₹3.00 Cr onwards' },
    { type: '3 BHK Premium', size: '2,100–2,200 sq ft', price: '₹3.75 Cr onwards' },
    { type: '3 BHK Grande', size: '2,400–2,600 sq ft', price: '₹4.30 Cr onwards' },
    { type: '4 BHK', size: '3,100–3,200 sq ft', price: '₹5.75 Cr onwards' },
    { type: '4 BHK Premium', size: '3,400–3,500 sq ft', price: '₹6.30 Cr onwards' },
  ],
  unitBodyFallback: `• **3 BHK** — **1,600–1,700 sq ft** — **₹3.00 Cr onwards**

• **3 BHK Premium** — **2,100–2,200 sq ft** — **₹3.75 Cr onwards**

• **3 BHK Grande** — **2,400–2,600 sq ft** — **₹4.30 Cr onwards**

• **4 BHK** — **3,100–3,200 sq ft** — **₹5.75 Cr onwards**

• **4 BHK Premium** — **3,400–3,500 sq ft** — **₹6.30 Cr onwards**

Pricing includes basic price and car parking. Confirm the live price sheet with Propz before booking.`,
};

async function findExisting(cfg) {
  const bySlug = await Project.findOne({
    $or: [
      { slug: { $in: cfg.lookupSlugs } },
      { previousSlugs: { $in: cfg.lookupSlugs } },
      { slug: cfg.slug },
    ],
  });
  if (bySlug) return bySlug;
  const all = await Project.find({}, 'name slug').lean();
  const hit = all.find((p) => cfg.lookupNames.some((re) => re.test(String(p.name || ''))));
  if (!hit) return null;
  return Project.findById(hit._id);
}

async function main() {
  await connectDB();
  const cfg = CFG;
  const imported = await importGoogleDocWriteup(cfg.docUrl);
  const sections = imported.detailSections || {};
  const detailSections = {
    about: cleanSection(sections.about),
    unitConfiguration: cleanSection(sections.unitConfiguration),
    amenities: cleanSection(sections.amenities),
    location: cleanSection(sections.location),
    developer: cleanSection(sections.developer),
    faq: { intro: fixSpacing(sections.faq?.intro || `FAQs — ${cfg.name}`) },
    expertOpinion: cleanSection(sections.expertOpinion),
  };

  detailSections.about.title = detailSections.about.title || `About ${cfg.name}`;
  detailSections.about.lead = detailSections.about.lead || cfg.name;
  detailSections.unitConfiguration.title =
    detailSections.unitConfiguration.title || `Floor Plans and Pricing at ${cfg.name}`;
  if (!detailSections.unitConfiguration.body || detailSections.unitConfiguration.body.length < 120) {
    detailSections.unitConfiguration.body = cfg.unitBodyFallback;
  } else if (!/₹|Cr/i.test(detailSections.unitConfiguration.body)) {
    detailSections.unitConfiguration.body = `${cfg.unitBodyFallback}\n\n${detailSections.unitConfiguration.body}`;
  }
  detailSections.amenities.title = detailSections.amenities.title || 'Amenities & Lifestyle';
  detailSections.location.title = detailSections.location.title || 'Location & Neighbourhood';
  detailSections.developer.title = detailSections.developer.title || 'About the Developer — L&T Realty';

  let description = cleanBody(imported.description) || detailSections.about.body.split('\n\n')[0] || '';
  const importedFaqs = normalizeFaqs(imported.faqs);
  const seoKeywords = filterSeoKeywords(imported.seoKeywords);

  const payload = {
    name: cfg.name,
    title: cfg.name,
    slug: cfg.slug,
    location: cfg.location,
    locationLink: cfg.locationLink,
    latitude: cfg.latitude,
    longitude: cfg.longitude,
    area: cfg.area,
    builder: cfg.builder,
    developer: cfg.developer,
    type: cfg.type,
    status: cfg.status,
    priceRange: cfg.priceRange,
    price: cfg.priceRange,
    sizes: cfg.sizes,
    units: cfg.units,
    possession: cfg.possession,
    rera: cfg.rera,
    amenities: cfg.amenities,
    unitConfigs: cfg.unitConfigs,
    description,
    detailSections,
    seoTitle: formatMetaTitle(fixSpacing(imported.seoTitle || cfg.seoTitleFallback)),
    seoDescription: fixSpacing(imported.seoDescription || cfg.seoDescFallback).slice(0, 320),
    seoKeywords,
    heroTitle: cfg.heroTitle,
    publicDisplayName: '',
    approvalStatus: 'draft',
    isPublished: false,
    createdBy: 'admin',
  };

  const existing = await findExisting(cfg);
  if (existing) {
    const faqs = mergeProjectFaqsForImport(
      { ...existing.toObject(), sizes: cfg.sizes, priceRange: cfg.priceRange },
      importedFaqs,
    );
    const previous = new Set(
      [...(existing.previousSlugs || []), existing.slug, ...cfg.lookupSlugs].filter(Boolean),
    );
    await Project.updateOne(
      { _id: existing._id },
      { $set: { ...payload, faqs }, $addToSet: { previousSlugs: { $each: [...previous] } } },
    );
    console.log(`UPDATED draft: ${cfg.name} (${cfg.slug}) · faqs=${faqs.length} · id=${existing._id}`);
  } else {
    const faqs = mergeProjectFaqsForImport(payload, importedFaqs);
    const created = await Project.create({ ...payload, faqs, image: '', gallery: [] });
    console.log(`CREATED draft: ${cfg.name} (${cfg.slug}) · faqs=${faqs.length} · id=${created._id}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
