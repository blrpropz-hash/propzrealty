/**
 * Create/update Assetz Paradise, Melodies of Life, Meru & Meadow, Zen & Sato,
 * Sora & Saki from Google Docs as DRAFT.
 *
 * Usage (from server/): node scripts/createDraftProjectsBatch5.js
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
    name: 'Assetz Paradise',
    lookupNames: [/assetz\s*paradise/i],
    lookupSlugs: [
      'assetz-paradise',
      'assetz-paradise-4bhk-villa-hennur-road-north-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/17ZuJ9IPaemIlL5HRFNOPfIuaaW5bUZgm8bEv1Q6R7M0/edit',
    slug: 'assetz-paradise-4bhk-villa-hennur-road-north-bangalore',
    location: 'Off Hennur Main Road, Chikkagubbi, North Bangalore',
    area: 'Hennur Road',
    builder: 'Assetz Property Group',
    developer: 'Assetz Property Group',
    type: 'villa',
    status: 'New Launch',
    priceRange: '₹3.80 Cr onwards',
    sizes: '4 BHK Villa',
    units: '188 villas · 8 acres',
    possession: 'December 2030',
    rera: 'As per RERA filing — verify on Karnataka RERA',
    heroTitle:
      'Assetz Paradise by Assetz Property Group on Hennur Road Chikkagubbi North Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback:
      'Luxurious and spacious 4 BHK Villas for sale near Hennur Road, North Bangalore | Assetz Paradise',
    seoDescFallback:
      'Assetz Paradise – Luxurious 4 BHK Villas for sale on Hennur Road, North Bangalore. 8 acres, 188 units, 25+ amenities, possession Dec 2030. Book a free site visit today with Propz Realty!',
    amenities: [
      '25+ Amenities',
      'Clubhouse',
      'Swimming Pool',
      'Basketball Court',
      'Tennis Court',
      'Gymnasium',
      'Kids Play Area',
      'Landscaped Gardens',
      'Jogging Track',
      '24x7 Security',
    ],
    unitConfigs: [
      { type: '4 BHK Villa', size: '3,259 sq ft', price: '₹3.80 Cr onwards' },
      { type: '4 BHK Villa', size: '3,944 sq ft', price: '₹4.10 Cr onwards' },
    ],
    unitBodyFallback: `• **4 BHK Villa** — **3,259 sq ft** — **₹3.80 Cr onwards**

• **4 BHK Villa** — **3,944 sq ft** — **₹4.10 Cr onwards**

Carpet areas approximately 2,652–3,215 sq ft. Confirm the live price sheet with Propz before booking.`,
  },
  {
    name: 'Assetz Melodies of Life',
    lookupNames: [/melodies\s*of\s*life/i, /assetz\s*melodies/i],
    lookupSlugs: [
      'assetz-melodies-of-life',
      'assetz-melodies-of-life-3bhk-apartments-off-hosa-road-south-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/1YWChm1iwHIdg4Hcb6i0NwwRHBEeiwM0swy7mwZ_DtZ0/edit',
    slug: 'assetz-melodies-of-life-3bhk-apartments-off-hosa-road-south-bangalore',
    location: 'Off Hosa Road / Sarjapur Road, Choodasandra, South East Bangalore',
    area: 'Hosa Road',
    builder: 'Assetz Property Group',
    developer: 'Assetz Property Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹2.38 Cr onwards',
    sizes: '3 BHK',
    units: '204 units · 3 acres within 40-acre township · 70%+ open space',
    possession: '2030 onwards',
    rera: 'Confirm project RERA with developer / Karnataka RERA',
    heroTitle:
      'Assetz Melodies of Life by Assetz Property Group off Hosa Road Choodasandra Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback:
      '3 BHK luxury Apartments for sale off Hosa Road, Choodasandra, Bangalore | Assetz Melodies of Life',
    seoDescFallback:
      'Assetz Melodies of Life – 3 BHK luxury apartments for sale off Hosa Road, Choodasandra. 204 units, 70%+ open space, 40-acre township, possession 2030. Book a site visit today with Propz Realty!',
    amenities: [
      'Clubhouse',
      'Swimming Pool',
      'Health Club',
      'Multipurpose Party Hall',
      'Indoor Games',
      'Sports Courts',
      'Jogging Track',
      'Kids Play Area',
      'Landscaped Gardens',
      '70%+ Open Space',
    ],
    unitConfigs: [
      { type: '3 BHK Luxury', size: '1,827–1,853 sq ft', price: '₹2.38 Cr – ₹2.41 Cr onwards' },
    ],
    unitBodyFallback: `• **3 BHK Luxury** — **1,827–1,853 sq ft** — **₹2.38 Cr – ₹2.41 Cr onwards**

Confirm the live price sheet with Propz before booking.`,
  },
  {
    name: 'Assetz Meru & Meadow',
    lookupNames: [/meru\s*&?\s*meadow/i, /assetz\s*meru/i],
    lookupSlugs: [
      'assetz-meru-meadow',
      'assetz-meru-meadow-3bhk-apartments-on-kanakapura-road-south-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/1sdR6HfP_6LqcqfHZRdCDGqxB5KG3-Qhvpx51p0pEGPc/edit',
    slug: 'assetz-meru-meadow-3bhk-apartments-on-kanakapura-road-south-bangalore',
    location: 'Kuvempu Nagar Main Road, Vasantha Vallabha Nagar, Vasanthapura, Kanakapura Road',
    area: 'Kanakapura Road',
    builder: 'Assetz Property Group',
    developer: 'Assetz Property Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹2.72 Cr onwards',
    sizes: '3 BHK',
    units: '520 units · ~5 acres · 87% open space',
    possession: 'November 2030',
    rera: 'PRM/KA/RERA/1251/310/PR/130625/007828',
    heroTitle:
      'Assetz Meru & Meadow by Assetz Property Group on Kanakapura Road South Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback:
      '3 BHK Apartments for sale on Kanakapura Road, South Bangalore | Assetz Meru & Meadow',
    seoDescFallback:
      'Assetz Meru & Meadow – 3 BHK apartments on Kanakapura Road, South Bangalore. 5 acres, 87% open space, 520 units, possession Nov 2030. Book a site visit today with Propz Realty!',
    amenities: [
      '30+ Amenities',
      'Clubhouse',
      'Swimming Pool',
      'Gymnasium',
      'Indoor Recreation',
      'Landscaped Open Space',
      'Kids Play Area',
      'Jogging Track',
      'Sports Courts',
      '24x7 Security',
    ],
    unitConfigs: [
      { type: '3 BHK', size: '1,891 sq ft', price: '₹2.72 Cr onwards' },
      { type: '3 BHK', size: '2,061 sq ft', price: '₹2.95 Cr onwards' },
      { type: '3 BHK', size: '2,111 sq ft', price: '₹3.04 Cr onwards' },
    ],
    unitBodyFallback: `• **3 BHK** — **1,891 sq ft** — **₹2.72 Cr onwards**

• **3 BHK** — **2,061 sq ft** — **₹2.95 Cr onwards**

• **3 BHK** — **2,111 sq ft** — **₹3.04 Cr onwards**

Confirm the live price sheet with Propz before booking.`,
  },
  {
    name: 'Assetz Zen & Sato',
    lookupNames: [/zen\s*&?\s*sato/i, /assetz\s*zen/i],
    lookupSlugs: [
      'assetz-zen-sato',
      'assetz-zen-and-sato-3bhk-4bhk-apartments-bagalur-main-road-yelahanka-north-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/1B_jGyKAl4zsDhxG9PI3AbA3Fc6Bjead24FMqiX2R_sA/edit',
    slug: 'assetz-zen-and-sato-3bhk-4bhk-apartments-bagalur-main-road-yelahanka-north-bangalore',
    location: 'Bagalur Main Road, Sathanur, Yelahanka, North Bangalore',
    area: 'Yelahanka',
    builder: 'Assetz Property Group',
    developer: 'Assetz Property Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹2.91 Cr onwards',
    sizes: '3 & 4 BHK',
    units: '412 units · 7 acres',
    possession: '2030 (RERA March–May 2030 — confirm)',
    rera: 'As per RERA filing — verify on Karnataka RERA',
    heroTitle:
      'Assetz Zen & Sato by Assetz Property Group on Bagalur Main Road Yelahanka Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback:
      'Luxurious 3 and 4 BHK Apartments for sale in Yelahanka, Bangalore | Assetz Zen & Sato',
    seoDescFallback:
      'Assetz Zen & Sato – 3 and 4 BHK Japanese Zen-themed apartments for sale on Bagalur Main Road, Yelahanka. 7 acres, 412 units, 30+ amenities, possession 2030. Book a site visit today with Propz Realty!',
    amenities: [
      '30+ Amenities',
      'Clubhouse',
      'Swimming Pool',
      'Kids Pool',
      'Gymnasium',
      'Yoga / Wellness',
      'Landscaped Gardens',
      'Kids Play Area',
      'Indoor Games',
      '24x7 Security',
    ],
    unitConfigs: [
      { type: '3 BHK', size: '2,150–2,203 sq ft', price: '₹2.91 Cr onwards' },
      { type: '4 BHK', size: '2,955–3,000 sq ft', price: '₹3.80 Cr onwards' },
    ],
    unitBodyFallback: `• **3 BHK** — **2,150–2,203 sq ft** — **₹2.91 Cr onwards**

• **4 BHK** — **2,955–3,000 sq ft** — **₹3.80 Cr onwards**

Confirm the live price sheet with Propz before booking.`,
  },
  {
    name: 'Assetz Sora & Saki',
    lookupNames: [/sora\s*&?\s*saki/i, /assetz\s*sora/i],
    lookupSlugs: [
      'assetz-sora-saki',
      'assetz-sora-and-saki-3bhk-4bhk-apartments-near-bagalur-north-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/1I-DQ62-dYXMRJwPjCB0z-0ZByyEn61JyrGFIB0WDJHI/edit',
    slug: 'assetz-sora-and-saki-3bhk-4bhk-apartments-near-bagalur-north-bangalore',
    location: 'Gummanahalli, KIADB Aerospace Park, Bagalur / BK Halli Road, North Bangalore',
    area: 'Bagalur',
    builder: 'Assetz Property Group',
    developer: 'Assetz Property Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹1.92 Cr onwards',
    sizes: '2, 3, 3.5 & 4 BHK',
    units: '358 units · 2 towers',
    possession: 'Late 2028',
    rera: 'PRM/KA/RERA/1251/309/PR/060324/006692',
    heroTitle:
      'Assetz Sora & Saki by Assetz Property Group in Bagalur KIADB Aerospace Park North Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitleFallback:
      'Premium and luxurious 3 and 4 BHK Apartments for sale in Bagalur, North Bangalore | Assetz Sora & Saki',
    seoDescFallback:
      'Assetz Sora & Saki – 3 and 4 BHK apartments for sale in Bagalur, KIADB Aerospace Park, North Bangalore. 2 towers, 358 units, 30+ amenities, possession 2028. Book a site visit today with Propz Realty!',
    amenities: [
      '30+ Amenities',
      'Clubhouse',
      'Indoor Games',
      'Salon & Spa',
      'Amphitheatre',
      'Party Area',
      'Landscaped Gardens',
      'Open Courtyards',
      'Kids Play Area',
      '24x7 Security',
    ],
    unitConfigs: [
      { type: 'Studio', size: '248–285 sq ft', price: '₹28 Lacs onwards' },
      { type: '2 BHK + 2T', size: '1,537 sq ft', price: '₹1.92 Cr onwards' },
      { type: '3 BHK + 3T', size: '1,670–1,883 sq ft', price: '₹2.08 Cr onwards' },
      { type: '3.5 BHK', size: '2,168 sq ft', price: '₹2.71 Cr onwards' },
      { type: '4 BHK', size: '2,168 sq ft', price: '₹2.78 Cr onwards' },
    ],
    unitBodyFallback: `• **Studio** — **248–285 sq ft** — **₹28 Lacs onwards**

• **2 BHK + 2T** — **1,537 sq ft** — **₹1.92 Cr onwards**

• **3 BHK + 3T** — **1,670–1,883 sq ft** — **₹2.08 Cr onwards**

• **3.5 BHK** — **2,168 sq ft** — **₹2.71 Cr onwards**

• **4 BHK** — **2,168 sq ft** — **₹2.78 Cr onwards**

Confirm the live price sheet with Propz before booking.`,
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
  if (
    detailSections.unitConfiguration.body &&
    detailSections.unitConfiguration.body.length < 80 &&
    cfg.unitBodyFallback
  ) {
    detailSections.unitConfiguration.body = cfg.unitBodyFallback;
  }

  let description = cleanBody(imported.description) || detailSections.about.body.split('\n\n')[0] || '';
  if (description.length < 120 || (/Book a site visit today/i.test(description) && description.length < 400)) {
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
