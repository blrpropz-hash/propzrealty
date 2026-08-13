/**
 * Create/update Assetz Trees & Tandem from Google Doc as DRAFT.
 * Usage (from server/): node scripts/createDraftAssetzTreesTandem.js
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
  name: 'Assetz Trees & Tandem',
  lookupNames: [/trees?\s*&?\s*tandem/i, /assetz\s*trees?/i],
  lookupSlugs: [
    'assetz-trees-tandem',
    'assetz-tree-tandem',
    'assetz-trees-and-tandem-3bhk-apartments-on-huskur-road-kodathi-sarjapur-bangalore',
  ],
  docUrl: 'https://docs.google.com/document/d/1N7Z6Yj5dkQFfU6tr0QkSl4f39811Vpa50asTNzTXabM/edit',
  slug: 'assetz-trees-and-tandem-3bhk-apartments-on-huskur-road-kodathi-sarjapur-bangalore',
  location: '31/1, Dommasandra Huskur Road, Chokkasandra, Avalahalli, Karnataka 560099',
  locationLink: 'https://maps.app.goo.gl/9dCgs8dWYNcUeh8W8',
  latitude: 12.873458238240476,
  longitude: 77.71668019654919,
  area: 'Sarjapur Road',
  builder: 'Assetz Property Group',
  developer: 'Assetz Property Group',
  type: 'apartment',
  status: 'New Launch',
  priceRange: '₹2.20 Cr onwards',
  sizes: '3 BHK',
  units: '2 towers · 7 acres · 90% open space',
  possession: 'August 2029 (RERA) · target ~Dec 2028',
  rera: 'PRM/KA/RERA/1251/308/PR/280325/007636',
  heroTitle:
    'Assetz Trees & Tandem by Assetz Property Group on Huskur Road Kodathi Sarjapur Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
  seoTitleFallback:
    'Premium 3 BHK Apartments for sale in Kodathi, Sarjapur Rd, Bangalore | Assetz Trees & Tandem',
  seoDescFallback:
    'Assetz Trees & Tandem – premium and spacious 3 BHK homes for sale in Kodathi off Sarjapur Road, Bangalore. 7 acres, 90% open space, 30+ amenities, possession 2029. Book a site visit today with Propz Realty!',
  amenities: [
    '30+ Amenities',
    '16,000+ sq ft Clubhouse',
    'Swimming Pool',
    'Gymnasium',
    'Landscaped Open Space',
    'Kids Play Area',
    'Sports Courts',
    'Jogging Track',
    '90% Open Space',
    '24x7 Security',
  ],
  unitConfigs: [
    { type: '3 BHK (compact)', size: '1,885 sq ft', price: '₹2.20 Cr onwards' },
    { type: '3 BHK (large)', size: '2,142 sq ft', price: '₹2.40 Cr onwards' },
  ],
  unitBodyFallback: `• **3 BHK (compact)** — **1,885 sq ft** — **₹2.20 Cr onwards**

• **3 BHK (large)** — **2,142 sq ft** — **₹2.40 Cr onwards**

Confirm the live price sheet with Propz before booking.`,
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
  if (!detailSections.unitConfiguration.body || detailSections.unitConfiguration.body.length < 40) {
    detailSections.unitConfiguration.body = cfg.unitBodyFallback;
  }
  detailSections.amenities.title = detailSections.amenities.title || 'Amenities & Lifestyle';
  detailSections.location.title = detailSections.location.title || 'Location & Neighbourhood';
  detailSections.developer.title =
    detailSections.developer.title || 'About the Developer — Assetz Property Group';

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
