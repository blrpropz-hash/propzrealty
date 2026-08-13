/**
 * Create/update CKPC Winds of Change + Sattva Songbird from Google Docs as DRAFT.
 *
 * Usage (from server/):
 *   node scripts/createDraftProjectsFromDocs.js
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

function filterSeoKeywords(keywords, projectHint) {
  const skip = /^(slug|meta|configuration|saleable|price|amenities|location|about|faq|expert|possession|floor plans)/i;
  const hint = String(projectHint || '').toLowerCase();
  return [...new Set((keywords || []).map((k) => fixSpacing(k)).filter(Boolean))]
    .filter((k) => k.length >= 8 && k.length <= 120 && !skip.test(k) && !k.endsWith(':'))
    .filter((k) => !hint || k.toLowerCase().includes(hint.split(/\s+/)[0]) || k.length < 80)
    .slice(0, 16);
}

const PROJECTS = [
  {
    name: 'CKPC Winds of Change',
    lookupNames: [/winds?\s*of\s*change/i, /ckpc/i],
    lookupSlugs: [
      'ckpc-winds-of-change',
      'winds-of-change',
      'ckpc-winds-of-change-1bhk-2bhk-3bhk-4bhk-apartments-for-sale-near-yelahanka-north-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/108IJ1JEO_ON5QjNi-e_hXn6M1whIPmh-iULFagYy_OM/edit',
    slug: 'ckpc-winds-of-change-1bhk-2bhk-3bhk-4bhk-apartments-for-sale-near-yelahanka-north-bangalore',
    location: 'Yelahanka, Singanayakanahalli, off Doddaballapura Road, Bengaluru – 560064',
    area: 'Yelahanka',
    builder: 'CKPC Properties',
    developer: 'CKPC Properties',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹1.00 Cr onwards',
    pricePerSqft: '',
    sizes: '1, 2, 2 BHK + Study, 3 & 4 BHK',
    units: '438 homes · 9 towers · B+G+6',
    possession: 'March 2029',
    rera: 'PRM/KA/RERA/1251/472/PR/210525/007765',
    heroTitle:
      'CKPC Winds of Change by CKPC Properties in Yelahanka North Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    amenities: [
      '33,000 sq ft Clubhouse',
      'Terrace Pool',
      'Gymnasium',
      'Yoga Deck',
      'Badminton Court',
      'Indoor Games',
      'Outdoor Theatre',
      'Pickleball Court',
      'Basketball Court',
      'Beach Volleyball',
      'Box Cricket',
      'Skate Park',
      'Children Play Area',
      'Jogging Track',
      'Outdoor Gym',
      'Creche',
      'Forest Trail Walk',
      'Skywalk',
      'Party Lawn',
      'IGBC Gold Pre-certified',
    ],
    unitConfigs: [
      { type: '1 BHK', size: '689 sq ft', price: '₹1.00 Cr onwards' },
      { type: '2 BHK', size: '—', price: 'On request' },
      { type: '2 BHK + Study', size: '—', price: 'On request' },
      { type: '3 BHK', size: '—', price: 'On request' },
      { type: '4 BHK', size: '2,353 sq ft', price: '₹2.72 Cr onwards' },
    ],
  },
  {
    name: 'Sattva Songbird',
    lookupNames: [/sattva\s*songbird/i, /songbird/i],
    lookupSlugs: [
      'sattva-songbird',
      'sattva-songbird-studio-1bhk-2bhk-3bhk-row-houses-budigere-road-whitefield-bangalore',
    ],
    docUrl: 'https://docs.google.com/document/d/1cQfQHXrHCNSo2olTKOLuBrhMc3yPAUWX9vikeH5DnKs/edit',
    slug: 'sattva-songbird-studio-1bhk-2bhk-3bhk-row-houses-budigere-road-whitefield-bangalore',
    location: 'Virgonagar, Budigere Cross, Old Madras Road, Bangalore',
    area: 'Budigere Road',
    builder: 'Sattva Group',
    developer: 'Sattva Group',
    type: 'apartment',
    status: 'New Launch',
    priceRange: '₹67.40 Lacs onwards',
    pricePerSqft: '',
    sizes: 'Studio, 1, 2, 2.5, 3 BHK & Row Houses',
    units: '6 towers · 58 row houses · 16 acres',
    possession: 'December 2028 (RERA May 2029)',
    rera: 'PRM/KA/RERA/1251/446/PR/060924/007008',
    heroTitle:
      'Sattva Songbird by Sattva Group on Budigere Road near Whitefield Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location',
    amenities: [
      '45+ Amenities',
      'Swimming Pool',
      'Kids Pool',
      'Outdoor Gym',
      'Tennis Court',
      'Basketball Court',
      'Jogging Track',
      'Multipurpose Court',
      'Cricket Pitch',
      'Skating Rink',
      'Kids Play Area',
      'Landscaped Gardens',
      'Senior Citizen Zone',
      'Temple Complex',
      'Party Lawn',
      'Two Clubhouses',
    ],
    unitConfigs: [
      { type: 'Studio', size: '468 sq ft', price: '₹67.40 Lacs onwards' },
      { type: '1 BHK + 1T', size: '753 sq ft', price: '₹1.10 Cr onwards' },
      { type: '2 BHK + 2T', size: '1,280 sq ft', price: '₹1.82 Cr onwards' },
      { type: '2.5 BHK + 2T', size: '1,398 sq ft', price: '₹1.98 Cr onwards' },
      { type: 'Row House', size: '—', price: 'Up to ₹5.67 Cr' },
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

  // Prefer richer lead from about if title-like lead is just the name
  if (!detailSections.about.title) {
    detailSections.about.title = `About ${cfg.name}`;
  }

  const description = cleanBody(imported.description) || detailSections.about.body.split('\n\n')[0] || '';
  const importedFaqs = normalizeFaqs(imported.faqs);
  const seoKeywords = filterSeoKeywords(imported.seoKeywords, cfg.name);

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
    pricePerSqft: cfg.pricePerSqft,
    sizes: cfg.sizes,
    units: cfg.units,
    possession: cfg.possession,
    rera: cfg.rera,
    amenities: cfg.amenities,
    unitConfigs: cfg.unitConfigs,
    description,
    detailSections,
    seoTitle: formatMetaTitle(imported.seoTitle || cfg.name),
    seoDescription: fixSpacing(imported.seoDescription || description).slice(0, 320),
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
    return { action: 'updated', name: cfg.name, id: String(existing._id), slug: cfg.slug, faqs: faqs.length };
  }

  const faqs = mergeProjectFaqsForImport(payload, importedFaqs);
  const created = await Project.create({ ...payload, faqs, image: '', gallery: [] });
  return { action: 'created', name: cfg.name, id: String(created._id), slug: cfg.slug, faqs: faqs.length };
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
