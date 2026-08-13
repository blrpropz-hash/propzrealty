/**
 * Apply Amrutha LakeVista write-up (SEO slug, keywords, sections + merge FAQs).
 *
 * Usage (from server/): node scripts/updateAmruthaLakeVistaContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');
const { formatMetaTitle } = require('../lib/formatMetaTitle');

const LOOKUP_SLUG = 'amrutha-lakevista';
const NEW_SLUG = '3bhk-flats-for-sale-amrutha-lakevista-by-amrutha-shelters-whitefield-bangalore';
const DOC_URL =
  'https://docs.google.com/document/d/1YBJOTazFEee9NT8IEjhncU7jNA8hxern29TSxmC7iaQ/edit';

const BANNER_HERO_TITLE =
  'Amrutha LakeVista By Amrutha Shelters Near Whitefield Bangalore | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location';

/** Keywords Section only — not auto-extracted bold phrases. */
const SEO_KEYWORDS = [
  'Amrutha LakeVista by Amrutha Shelters Bangalore',
  'New Launch Amritha LakeVista Whitefield Bangalore',
  'Amrutha LakeVista Master Plan',
  'Amrutha LakeVista Location',
  'Amrutha LakeVista Price',
  'Amrutha LakeVista Address',
  'Premium 3bhk flats for sale in Amrutha LakeVista near the Biergarten Whitefield',
  'Buy Premium 3bhk flats at Amrutha LakeVista in Glentree Academy Bangalore',
  'Amrutha LakeVista Amenities',
];

function buildDefaultFaqs(project) {
  const area = project.area || project.location || 'Bengaluru';
  const developer = project.developer || project.builder || 'the developer';
  const possession = project.possession || 'as per the builder schedule';
  const rera = project.rera || 'shared on request during your site visit';
  const configs = project.sizes || 'multiple configurations';
  const price = project.priceRange || 'market-linked pricing';
  const status = project.status || 'available';
  const name = project.name;

  return [
    {
      question: `What is the starting price of ${name}?`,
      answer: `${name} is listed from ${price}${project.pricePerSqft ? ` (${project.pricePerSqft})` : ''}. Final unit pricing depends on configuration, floor, facing, and current builder offers.`,
    },
    {
      question: `Which unit configurations are available at ${name}?`,
      answer: `This project offers ${configs}. See the unit configuration section for sizes, indicative pricing, and floor plan access.`,
    },
    {
      question: `When is possession expected for ${name}?`,
      answer: `Indicative possession is ${possession}. Status is "${status}" — confirm the handover timeline with Propz during your site visit.`,
    },
    {
      question: `Is ${name} RERA registered?`,
      answer: `RERA reference: ${rera}. Propz Realty helps you verify registration and key compliance documents before you book.`,
    },
    {
      question: `Who is the developer of ${name}?`,
      answer: `${name} is developed by ${developer}. Propz works directly with verified builders for transparent pricing and site visits.`,
    },
    {
      question: `Where is ${name} located?`,
      answer: `${name} is in ${area}. Check the location section for connectivity, landmarks, and neighbourhood highlights.`,
    },
    {
      question: `How do I book a site visit for ${name}?`,
      answer: `Use the Book Site Visit button on this page or call Propz Realty. We coordinate guided visits with the builder sales team.`,
    },
    {
      question: `Can I compare ${name} with other projects in ${area}?`,
      answer: `Yes. Shortlist this project, add similar options, and use Compare on Propz to review price, configuration, and possession.`,
    },
  ];
}

function mergeFaqs(existingFaqs, defaultFaqs, importedFaqs) {
  const seen = new Set();
  const merged = [];

  const push = (row) => {
    const question = String(row?.question || '').trim();
    const answer = String(row?.answer || '').trim();
    if (!question || !answer) return;
    const key = question.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    merged.push({ question, answer });
  };

  for (const row of existingFaqs || []) push(row);
  for (const row of defaultFaqs || []) push(row);
  for (const row of importedFaqs || []) push(row);

  return merged.slice(0, 20);
}

function fixSpacing(text) {
  return String(text || '')
    .replace(/\bof([A-Z])/g, 'of $1')
    .replace(/\bby([A-Z])/g, 'by $1')
    .replace(/\bin([A-Z])/g, 'in $1')
    .replace(/\|\s*/g, ' | ')
    .replace(/\s+\|\s+/g, ' | ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  await connectDB();

  const existing = await Project.findOne({
    $or: [{ slug: LOOKUP_SLUG }, { slug: NEW_SLUG }, { previousSlugs: LOOKUP_SLUG }],
  });
  if (!existing) {
    console.error(`Project not found: ${LOOKUP_SLUG}`);
    process.exit(1);
  }

  const slugTaken = await Project.findOne({
    slug: NEW_SLUG,
    _id: { $ne: existing._id },
  });
  if (slugTaken) {
    console.error(`Slug already used by another project: ${NEW_SLUG}`);
    process.exit(1);
  }

  const imported = await importGoogleDocWriteup(DOC_URL);
  const { docId: _docId, slug: _slug, slugUrl: _slugUrl, faqs: importedFaqs, ...payload } = imported;

  if (payload.detailSections?.about?.title) {
    payload.detailSections.about.title = fixSpacing(payload.detailSections.about.title);
  }
  if (payload.detailSections?.about?.lead) {
    payload.detailSections.about.lead = fixSpacing(payload.detailSections.about.lead);
  }

  const defaults = buildDefaultFaqs(existing.toObject());
  const beforeFaqs = Array.isArray(existing.faqs) ? existing.faqs.length : 0;
  const oldSlug = String(existing.slug || LOOKUP_SLUG).trim();

  const update = {
    slug: NEW_SLUG,
    seoTitle: formatMetaTitle(BANNER_HERO_TITLE),
    seoDescription: payload.seoDescription,
    seoKeywords: SEO_KEYWORDS,
    description: payload.description,
    detailSections: payload.detailSections,
    heroTitle: BANNER_HERO_TITLE,
    publicDisplayName: BANNER_HERO_TITLE,
    faqs: mergeFaqs(existing.faqs, defaults, importedFaqs),
  };

  const addPrevious = new Set([...(existing.previousSlugs || []), LOOKUP_SLUG, oldSlug].filter(Boolean));
  if (oldSlug && oldSlug !== NEW_SLUG) addPrevious.add(oldSlug);

  await Project.updateOne(
    { _id: existing._id },
    {
      $set: update,
      $addToSet: { previousSlugs: { $each: [...addPrevious] } },
    },
  );

  console.log(`Updated write-up for ${existing.name}`);
  console.log(`Slug: ${oldSlug} → ${NEW_SLUG}`);
  console.log(`URL: /projects/whitefield/${NEW_SLUG}`);
  console.log(`FAQs: ${beforeFaqs} existing + ${importedFaqs.length} from doc → ${update.faqs.length} total`);
  console.log(`SEO keywords: ${SEO_KEYWORDS.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
