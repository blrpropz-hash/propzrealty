/**
 * Create/update Lodha Luxe (Sadahalli) from Google Doc as DRAFT.
 * Usage (from server/): node scripts/createDraftLodhaLuxe.js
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
  const skip =
    /^(slug|meta|configuration|saleable|price|amenities|location|about|faq|expert|possession|floor plans)/i;
  return [...new Set((keywords || []).map((k) => fixSpacing(k)).filter(Boolean))]
    .filter((k) => k.length >= 8 && k.length <= 120 && !skip.test(k) && !k.endsWith(':'))
    .slice(0, 16);
}

const CFG = {
  name: 'Lodha Luxe',
  lookupNames: [/lodha\s*luxe/i, /lodha.*sadahalli/i],
  lookupSlugs: [
    'lodha-luxe',
    'lodha-luxe-sadahalli',
    'lodha-sadahalli-3bhk-4bhk-apartments-for-sale-off-airport-road-devanahalli-north-bangalore',
  ],
  docUrl: 'https://docs.google.com/document/d/1k3anx61uo687fmfehw9I8LSw692GRUInD1fTKxLyBWc/edit',
  slug: 'lodha-sadahalli-3bhk-4bhk-apartments-for-sale-off-airport-road-devanahalli-north-bangalore',
  location: 'Meenakunte, Tharabanahalli, Sadahalli, off Airport Road, Devanahalli, Bengaluru, Karnataka',
  locationLink: 'https://www.google.com/maps?q=Sadahalli,+Bengaluru,+Karnataka',
  latitude: 13.1985,
  longitude: 77.6552,
  area: 'Sadahalli',
  builder: 'Lodha Group',
  developer: 'Lodha Group',
  type: 'apartment',
  status: 'New Launch',
  priceRange: '₹3.10 Cr onwards',
  sizes: '3, 3.5 & 4 BHK',
  units: '70-acre estate · low-density first cluster',
  possession: 'December 2030',
  rera: 'RERA number to be updated once available',
  heroTitle:
    'Lodha Luxe by Lodha Group in Sadahalli off Airport Road North Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
  seoTitleFallback:
    '3, 3.5 & 4 BHK Lodha Luxe Apartments for sale in Sadahalli, off Airport Road, North Bangalore | Lodha Luxe',
  seoDescFallback:
    'Lodha Luxe, Sadahalli – Premium 3, 3.5 & 4 BHK apartments for sale off Airport Road, North Bangalore. 70-acre low-density estate, 50+ amenities, possession Dec 2030. Book a site visit with Propz Realty!',
  amenities: [
    '50+ Amenities',
    'Classical Clubhouse',
    'Multiple Swimming Pools',
    'Gymnasium',
    'Health Centre',
    'Jogging Track',
    'Cycling Track',
    'Tennis Court',
    'Multi-sport Courts',
    'Kids Play Area',
    'Creche',
    'Banquet Hall',
    'Pet Parks',
    'Co-working Spaces',
    'Fine Dining & Retail',
    'Landscaped Gardens',
    'Restored Lake',
  ],
  unitConfigs: [
    { type: '3 BHK', size: '2,300–2,400 sq ft', price: '₹3.10 Cr onwards' },
    { type: '3.5 BHK', size: '2,800–3,000 sq ft', price: '₹3.50 Cr onwards' },
    { type: '4 BHK', size: '3,500–4,000 sq ft', price: '₹5 Cr onwards' },
  ],
  unitBodyFallback: `• **3 BHK** — **2,300–2,400 sq ft** — **₹3.10 Cr onwards**

• **3.5 BHK** — **2,800–3,000 sq ft** — **₹3.50 Cr onwards**

• **4 BHK** — **3,500–4,000 sq ft** — **₹5 Cr onwards**

Pricing includes basic price, car parking, and clubhouse charges, along with BWSSB & BESCOM charges. Preferred location, legal, corpus, and floor-rise charges are extra, as are GST, stamp duty, and registration charges as per government norms. Confirm the live price sheet with Propz before booking.`,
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
    faq: { intro: fixSpacing(sections.faq?.intro || `FAQs — ${cfg.name}, Sadahalli`) },
    expertOpinion: cleanSection(sections.expertOpinion),
  };

  detailSections.about.title = detailSections.about.title || `About ${cfg.name}`;
  detailSections.about.lead = detailSections.about.lead || cfg.name;
  detailSections.unitConfiguration.title =
    detailSections.unitConfiguration.title || `Floor Plans and Pricing at ${cfg.name}, Sadahalli`;
  if (!detailSections.unitConfiguration.body || detailSections.unitConfiguration.body.length < 120) {
    detailSections.unitConfiguration.body = cfg.unitBodyFallback;
  } else if (!/₹|Cr/i.test(detailSections.unitConfiguration.body)) {
    detailSections.unitConfiguration.body = `${cfg.unitBodyFallback}\n\n${detailSections.unitConfiguration.body}`;
  }
  detailSections.amenities.title = detailSections.amenities.title || 'Amenities & Lifestyle';
  detailSections.location.title = detailSections.location.title || 'Location & Neighbourhood';
  detailSections.developer.title =
    detailSections.developer.title || 'About the Developer — Lodha Group';

  let description =
    cleanBody(imported.description) || detailSections.about.body.split('\n\n')[0] || '';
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
