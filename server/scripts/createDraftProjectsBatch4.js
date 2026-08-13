/**
 * Create/update Assetz Twin Lake City, Brigade Belvedere, Assetz Mizumi Reserve,
 * Assetz Miru & Miyo from Google Docs as DRAFT.
 *
 * Usage (from server/): node scripts/createDraftProjectsBatch4.js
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
    .replace(/\*{3,}/g, '**')
    .replace(/\*\*\s+/g, '**')
    .replace(/\s+\*\*/g, '**')
    .replace(/\*\*\s*\*\*/g, '**')
    .replace(/\bof([A-Z])/g, 'of $1')
    .replace(/\bby([A-Z])/g, 'by $1')
    .replace(/\bin([A-Z])/g, 'in $1')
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

function cleanSlug(slug) {
  return String(slug || '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const PROJECTS = [
  {
    name: 'Assetz Twin Lake City',
    lookupNames: [/twin\s*lake/i, /assetz\s*twin/i],
    lookupSlugs: [
      'assetz-twin-lake-city',
      'assetz-twin-lake-city-3bhk-4bhk-apartments-near-hennur-road-north-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/1CJ7tBJ-1YzhvLvkeG3IXOPfSXu4uS03dmhFOijEgw6c/edit',
    slug: 'assetz-twin-lake-city-3bhk-4bhk-apartments-near-hennur-road-north-bangalore',
    location: 'Off Hennur Main Road, North-East Bangalore',
    area: 'Hennur Road',
    builder: 'Assetz Property Group',
    developer: 'Assetz Property Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹2.82 Cr onwards',
    sizes: '3 & 4 BHK',
    units: '6 towers · 21 acres',
    possession: 'December 2030',
    rera: 'Under process — verify on Karnataka RERA',
    heroTitle:
      'Assetz Twin Lake City by Assetz Property Group on Hennur Road North Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback: 'Spacious 3 and 4 BHK Apartments for sale in Hennur Road, Bangalore | Assetz Twin Lake City',
    seoDescFallback:
      'Assetz Twin Lake City – Spacious 3 and 4 BHK apartments on Hennur Road, North Bangalore. 21 acres, 6 towers, 40+ amenities, possession Dec 2030. Book a site visit today with Propz Realty!',
    amenities: [
      '40+ Amenities',
      'Clubhouse',
      'Swimming Pool',
      'Gymnasium',
      'Basketball Court',
      'Net Cricket',
      'Kids Play Area',
      'Indoor Games',
      'Jogging Track',
      'Amphitheatre',
      '24x7 Security',
      'Twin Lake Landscaping',
    ],
    unitConfigs: [
      { type: '3 BHK', size: '2,090–2,349 sq ft', price: '₹2.82 Cr onwards' },
      { type: '4 BHK', size: '2,660–2,844 sq ft', price: '₹3.80 Cr onwards' },
    ],
    unitBodyFallback: `• **3 BHK** — **2,090–2,349 sq ft** — **₹2.82 Cr onwards**

• **4 BHK** — **2,660–2,844 sq ft** — **₹3.80 Cr onwards**

Confirm the live price sheet with Propz before booking.`,
  },
  {
    name: 'Brigade Belvedere',
    lookupNames: [/brigade\s*belvedere/i, /belvedere/i],
    lookupSlugs: [
      'brigade-belvedere',
      'brigade-belvedere-1bhk-2bhk-3bhk-apartments-at-budigere-cross-whitefield-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/1eRNWEqt_4Ta9RZqkulEPiWX7dxmFkQ5Vr0KBhQT4j_8/edit',
    slug: 'brigade-belvedere-1bhk-2bhk-3bhk-apartments-at-budigere-cross-whitefield-bangalore',
    location: 'Budigere Main Road, Budigere Cross, Cheemasandra, Bengaluru East',
    area: 'Budigere Cross',
    builder: 'Brigade Group',
    developer: 'Brigade Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹95 L onwards',
    sizes: '1, 2 & 3 BHK',
    units: '1,750 homes · 5 towers · 10.75 acres',
    possession: '2029–2031 (confirm with sales / RERA)',
    rera: 'PRM/KA/RERA/1251/446/PR/240326/008549',
    heroTitle:
      'Brigade Belvedere by Brigade Group at Budigere Cross near Whitefield Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback: 'Premium 1, 2 and 3 BHK Apartments for sale at Budigere Cross near Whitefield, Bangalore | Brigade Belvedere',
    seoDescFallback:
      'Brigade Belvedere – Premium 1, 2 and 3 BHK apartments at Budigere Cross, near Whitefield Bangalore. 10.75 acres, 1,750 homes, 25,000 sq ft clubhouse. Book a site visit today with Propz Realty!',
    amenities: [
      'Clubhouse',
      'Swimming Pool',
      'Tennis Court',
      'Pickleball Court',
      'Skating Rink',
      'Jogging Loop',
      'Outdoor Gym',
      'Kids Play Area',
      'Pet Park',
      'Meditation Deck',
      'Yoga Lawn',
      'Landscaped Zones',
    ],
    unitConfigs: [
      { type: '1 BHK + 1T', size: '715 sq ft', price: '₹95 L onwards' },
      { type: '2 BHK + 2T', size: '1,149 sq ft', price: '₹1.42 Cr onwards' },
      { type: '3 BHK + 2T', size: '1,443 sq ft', price: '₹1.74 Cr onwards' },
      { type: '3 BHK + 3T', size: '1,767 sq ft', price: '₹2.11 Cr onwards' },
      { type: '3 BHK + Study + Powder', size: '2,013 sq ft', price: '₹2.54 Cr onwards' },
    ],
  },
  {
    name: 'Assetz Mizumi Reserve',
    lookupNames: [/mizumi/i, /assetz\s*mizumi/i],
    lookupSlugs: [
      'assetz-mizumi-reserve',
      'assetz-mizumi-reserve-3bhk-4bhk-apartments-for-sale-near-hosa-road-kudlu-south-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/1lSx8Y5ZC523Q63xnDkdQDLNiqYiXM0JA8RBj-nUidzE/edit',
    slug: 'assetz-mizumi-reserve-3bhk-4bhk-apartments-for-sale-near-hosa-road-kudlu-south-bangalore',
    location: 'Kudlu, off Hosa Road, near HSR Layout, South East Bangalore',
    area: 'Hosa Road',
    builder: 'Assetz Property Group',
    developer: 'Assetz Property Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹2.45 Cr onwards',
    sizes: '3 & 4 BHK',
    units: 'G+21 · lakeside enclave · ~25 acres',
    possession: 'December 2030 (builder target Dec 2029)',
    rera: 'As per RERA filing — verify on Karnataka RERA',
    heroTitle:
      'Assetz Mizumi Reserve by Assetz Property Group in Kudlu off Hosa Road near HSR Layout Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback:
      'Luxury 3 and 4 BHK Apartments for sale in Kudlu off Hosa Road near HSR Layout, Bangalore | Assetz Mizumi Reserve',
    seoDescFallback:
      'Assetz Mizumi Reserve – Luxury 3 and 4 BHK lakeside apartments in Kudlu, off Hosa Road near HSR Layout. 25-acre enclave, 30+ amenities, two lakes, possession Dec 2030. Book a site visit today with Propz Realty!',
    amenities: [
      '30+ Amenities',
      '63,000 sq ft Clubhouse',
      'Swimming Pool',
      'Gymnasium',
      'Yoga Room',
      'Padel Court',
      'Pickleball Court',
      'Tennis Court',
      'Squash Court',
      'Badminton Court',
      'Bowling Alley',
      'Co-working Spaces',
      'Amphitheatre',
      'Pets Park',
      'Lakeside Open Space',
    ],
    unitConfigs: [
      { type: '3 BHK', size: '1,431–1,648 sq ft carpet', price: '₹2.45 Cr onwards' },
      { type: '4 BHK', size: '1,869 sq ft carpet', price: 'Up to ₹3.39 Cr' },
    ],
    unitBodyFallback: `• **3 BHK** — **1,431–1,648 sq ft carpet** — **₹2.45 Cr onwards**

• **4 BHK** — **1,869 sq ft carpet** — **up to ₹3.39 Cr**

Confirm the current price sheet with Propz during your site visit.`,
  },
  {
    name: 'Assetz Miru & Miyo',
    lookupNames: [/miru/i, /miyo/i, /assetz\s*miru/i],
    lookupSlugs: [
      'assetz-miru-miyo',
      'assetz-miru-miyo-3bhk-apartments-near-yelahanka-north-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/17V3wBdRGOBFRwGXyG8eJK6daol0mn-jT8Ry0itRFQsY/edit',
    slug: 'assetz-miru-miyo-3bhk-apartments-near-yelahanka-north-bangalore',
    location: 'Off Doddaballapur Main Road, Singanayakanahalli, Yelahanka, North Bangalore',
    area: 'Yelahanka',
    builder: 'Assetz Property Group',
    developer: 'Assetz Property Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹2.04 Cr onwards',
    sizes: '3 BHK',
    units: '350 units · 3 towers · ~6 acres',
    possession: 'December 2030 (RERA March 2031)',
    rera: 'As per RERA filing — verify on Karnataka RERA',
    heroTitle:
      'Assetz Miru & Miyo by Assetz Property Group in Yelahanka North Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback: 'Luxury 3 BHK Apartments for sale in Yelahanka, North Bangalore | Assetz Miru & Miyo',
    seoDescFallback:
      'Assetz Miru & Miyo – luxury 3 BHK apartments in Yelahanka, North Bangalore. 6 acres, 350 units, 30+ amenities, 77% open space. Possession Dec 2030. Book a site visit with Propz Realty!',
    amenities: [
      '30+ Amenities',
      '23,000 sq ft Clubhouse',
      'Swimming Pool',
      'Basketball Court',
      'Tennis Court',
      'Pickleball Court',
      'Amphitheatre',
      'Kids Play Area',
      'Pets Park',
      'Co-working Spaces',
      'Steam Room',
      'Yoga Deck',
    ],
    unitConfigs: [
      { type: '3 BHK', size: '1,774 sq ft', price: '₹2.04 Cr onwards' },
      { type: '3 BHK', size: '1,841 sq ft', price: '₹2.08 Cr onwards' },
    ],
  },
];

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

async function upsertOne(cfg) {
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

  if (!detailSections.about.title || /slug|whitefield\//i.test(detailSections.about.title)) {
    detailSections.about.title = `About ${cfg.name}`;
  }
  if (!detailSections.about.lead || /slug|whitefield\//i.test(detailSections.about.lead)) {
    detailSections.about.lead = cfg.name;
  }
  if (!detailSections.unitConfiguration.body && cfg.unitBodyFallback) {
    detailSections.unitConfiguration.body = cfg.unitBodyFallback;
  }

  let description = cleanBody(imported.description) || detailSections.about.body.split('\n\n')[0] || '';
  // Belvedere doc put meta lines into description — prefer about body when description is thin/meta-like
  if (description.length < 120 || /Book a site visit today/i.test(description) && description.length < 400) {
    const aboutFirst = detailSections.about.body.split('\n\n')[0];
    if (aboutFirst && aboutFirst.length > description.length) description = aboutFirst;
  }

  const importedFaqs = normalizeFaqs(imported.faqs);
  const seoKeywords = filterSeoKeywords(imported.seoKeywords);
  const slug = cleanSlug(cfg.slug || imported.slug);

  const seoTitle = formatMetaTitle(
    fixSpacing(imported.seoTitle || cfg.seoTitleFallback || cfg.name),
  );
  const seoDescription = fixSpacing(
    imported.seoDescription || cfg.seoDescFallback || description,
  ).slice(0, 320);

  const payload = {
    name: cfg.name,
    title: cfg.name,
    slug,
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
    seoTitle,
    seoDescription,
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
      {
        $set: { ...payload, faqs },
        $addToSet: { previousSlugs: { $each: [...previous] } },
      },
    );
    return { action: 'updated', name: cfg.name, id: String(existing._id), slug, faqs: faqs.length };
  }

  const faqs = mergeProjectFaqsForImport(payload, importedFaqs);
  const created = await Project.create({ ...payload, faqs, image: '', gallery: [] });
  return { action: 'created', name: cfg.name, id: String(created._id), slug, faqs: faqs.length };
}

async function main() {
  await connectDB();
  for (const cfg of PROJECTS) {
    const result = await upsertOne(cfg);
    console.log(
      `${result.action.toUpperCase()} draft: ${result.name} (${result.slug}) · faqs=${result.faqs} · id=${result.id}`,
    );
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
