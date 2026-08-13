/**
 * Create/update Assetz Soho & Sky from Google Doc as DRAFT.
 * Usage (from server/): node scripts/createDraftAssetzSohoSky.js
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
  name: 'Assetz Soho & Sky',
  lookupNames: [/soho\s*&?\s*sky/i, /assetz\s*soho/i],
  lookupSlugs: [
    'assetz-soho-sky',
    'assetz-soho-and-sky-3bhk-4bhk-apartments-near-jakkur-north-bangalore',
  ],
  docUrl: 'https://docs.google.com/document/d/139_FlvTkK4sPy7pt8jN8zuctbYrhqX39Y0Gq8yeBFpI/edit',
  slug: 'assetz-soho-and-sky-3bhk-4bhk-apartments-near-jakkur-north-bangalore',
  location: 'Jakkur Main Road, Srirampura near Yelahanka, off Bellary Road, North Bangalore',
  area: 'Jakkur',
  builder: 'Assetz Property Group',
  developer: 'Assetz Property Group',
  type: 'apartment',
  status: 'New Launch',
  priceRange: '₹2.57 Cr onwards',
  sizes: '3 & 4 BHK',
  units: '234 units · 4.5 acres · 75%+ open space',
  possession: 'Confirm with sales (listings cite Mar 2025–Sep 2026)',
  rera: 'As per RERA filing — verify on Karnataka RERA',
  heroTitle:
    'Assetz Soho & Sky by Assetz Property Group in Jakkur North Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
  seoTitleFallback:
    'Premium 3 and 4 BHK Apartments for sale in Jakkur, North Bangalore | Assetz Soho & Sky',
  seoDescFallback:
    'Assetz Soho & Sky – 3 and 4 BHK apartments for sale in Jakkur, North Bangalore. 4.5 acres, 234 units, 75%+ open space, 16,000 sq ft clubhouse. Book a site visit today with Propz Realty!',
  amenities: [
    '16,000 sq ft Clubhouse',
    'Swimming Pool',
    'Gymnasium',
    'Sauna',
    'Amphitheatre',
    'Kids Play Area',
    'Party Lawn',
    'Badminton Court',
    'Basketball Court',
    'Running Track',
    'Skating Area',
    'Cricket Ground',
    '75%+ Open Space',
  ],
  unitConfigs: [
    { type: '3 BHK', size: '2,015–2,489 sq ft', price: '₹2.57 Cr onwards' },
    { type: '4 BHK', size: '2,799 sq ft', price: '₹3.04 Cr onwards' },
  ],
  unitBodyFallback: `• **3 BHK** — **2,015–2,489 sq ft** — **₹2.57 Cr onwards**

• **4 BHK** — **2,799 sq ft** — **₹3.04 Cr onwards**

Confirm the live price sheet with Propz before booking.`,
  fallbackFaqs: [
    {
      question: 'What is the possession date?',
      answer:
        'Listed possession timelines vary by source between March 2025 and September 2026. Confirm the current construction status and possession date with Propz before booking.',
    },
    {
      question: 'What amenities does Assetz Soho & Sky offer?',
      answer:
        'A 16,000+ sq ft clubhouse, swimming pool, gymnasium, sauna, amphitheatre, kids play area, party lawn, and sports facilities including badminton, basketball, running track, skating area, and a cricket ground.',
    },
    {
      question: 'Where is Assetz Soho & Sky located?',
      answer:
        'On Jakkur Main Road, off Bellary Road, in Srirampura village near Yelahanka, North Bangalore — around 22 minutes / 26 km from Kempegowda International Airport and a short drive from Manyata Tech Park.',
    },
  ],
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
    faq: { intro: `FAQs — ${cfg.name}` },
    expertOpinion: cleanSection(sections.expertOpinion),
  };

  detailSections.about.title = detailSections.about.title || `About ${cfg.name}`;
  detailSections.about.lead = detailSections.about.lead || cfg.name;
  detailSections.unitConfiguration.title =
    detailSections.unitConfiguration.title || `Floor Plans and Pricing at ${cfg.name}`;
  detailSections.unitConfiguration.body = cfg.unitBodyFallback;
  detailSections.amenities.title = detailSections.amenities.title || 'Amenities & Lifestyle';
  detailSections.location.title = detailSections.location.title || 'Location & Neighbourhood';
  if (!detailSections.location.body || detailSections.location.body.length < 80) {
    detailSections.location.body =
      'Located on Jakkur Main Road, off Bellary Road, in Srirampura village near Yelahanka, North Bangalore — around 22 minutes / 26 km from Kempegowda International Airport and a short drive from Manyata Tech Park. Hebbal, Yelahanka, and the airport corridor are all a short drive away.';
  }
  detailSections.developer.title = detailSections.developer.title || 'About the Developer — Assetz Property Group';
  if (!detailSections.developer.body) {
    detailSections.developer.body =
      'Founded in 2006 and headquartered in Singapore, **Assetz Property Group** has built a strong Bangalore residential portfolio with design-led communities across North and South Bangalore.';
  }

  let description = cleanBody(imported.description) || detailSections.about.body.split('\n\n')[0] || '';
  const importedFaqs = normalizeFaqs(imported.faqs);
  const faqsSource = importedFaqs.length ? importedFaqs : cfg.fallbackFaqs;
  const seoKeywords = filterSeoKeywords(imported.seoKeywords);

  const payload = {
    name: cfg.name,
    title: cfg.name,
    slug: cfg.slug,
    location: cfg.location,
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
      faqsSource,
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
    const faqs = mergeProjectFaqsForImport(payload, faqsSource);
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
