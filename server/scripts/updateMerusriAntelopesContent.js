/**
 * Apply Merusri Antelopes write-up from Google Doc (SEO slug, keywords, sections + FAQs).
 *
 * Usage (from server/): node scripts/updateMerusriAntelopesContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');
const { formatMetaTitle } = require('../lib/formatMetaTitle');
const { projects: researchedUnits } = require('../data/projectUnitConfigs');
const { normalizeUnitRow } = require('./unitConfigHelpers');

const SIZES_LABEL = '4 BHK Villas';

const LOOKUP_SLUG = 'merusri-antelopes-villas';
const NEW_SLUG = '4bhk-luxury-villas-merusri-antelopes-devanahalli-bangalore';
const DOC_URL =
  'https://docs.google.com/document/d/1SN-Kdcy6MQ7gMeLjEOhm2joG_8JxAaZpt3sR9VYMqj0/edit';

const BANNER_HERO_TITLE =
  'Merusri Antelopes By Merusri Developers near Devanahalli Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location';

const SEO_TITLE = 'Buy 4BHK Villas at Merusri Antelopes Devanahalli | Propz Realty';
const SEO_DESCRIPTION =
  'Explore 4BHK luxury villas for sale at Merusri Antelopes,Devanahalli Bangalore. Check price, floor plans, amenities, locations, details and reviews by Propz Realty.';

const SEO_KEYWORDS = [
  'Luxury 4bhk villa community at Merusri Antelopes Bangalore',
  'Spacious 4bhk villas in Merusri Antelopes Bangalore',
  'Gated community 4bhk villas at Merusri Antelopes near Manipal Hospital Hebbal',
  'Luxury 4bhk villas for sale by Merusri Antelopes near Stonehill International School',
  '4bhk ultra-luxury villa by Merusri Antelopes near Taj Bangalore restaurants',
  'Spacious 4bhk villas for sale at Merusri Antelopes near Canadian International School',
  'Merusri Antelopes 4bhk Floor Plan',
  'Merusri Antelopes Villas Amenities',
  'Merusri Antelopes Villas New Launch in Devanahalli Bangalore',
  'Merusri Antelopes Brochure',
];

const UNIT_SECTION = {
  title: 'Pricing and Plans',
  lead: 'Merusri Antelopes — Luxury 4 BHK Villas in Devanahalli, North Bangalore',
  body: `Merusri Antelopes offers exclusive **4 BHK luxury villas** in a gated community at Devanahalli, North Bangalore. Villa sizes range from approximately **3,428 sq. ft. to 3,874 sq. ft.**, designed for spacious family living with premium finishes and private outdoor spaces.

**Indicative 4 BHK villa sizes & prices**

• 4 BHK Villa (Type A) — 3,428 sq. ft. — from **₹3.85 Cr Onwards**
• 4 BHK Villa (Type B) — 3,502 sq. ft. — from **₹3.95 Cr Onwards**
• 4 BHK Villa (Premium) — 3,874 sq. ft. — from **₹4.20 Cr Onwards**

Possession is expected around **December 2027**. Confirm the latest cost sheet, floor plans, and offers with Propz during your site visit.`,
};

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

  const slugTaken = await Project.findOne({ slug: NEW_SLUG, _id: { $ne: existing._id } });
  if (slugTaken) {
    console.error(`Slug already used: ${NEW_SLUG}`);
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

  payload.detailSections = payload.detailSections || {};
  payload.detailSections.unitConfiguration = UNIT_SECTION;

  const unitConfigs = (researchedUnits[NEW_SLUG] || []).map((row) => normalizeUnitRow(row));

  const defaults = buildDefaultFaqs({ ...existing.toObject(), sizes: SIZES_LABEL });
  const beforeFaqs = Array.isArray(existing.faqs) ? existing.faqs.length : 0;
  const oldSlug = String(existing.slug || LOOKUP_SLUG).trim();

  const update = {
    slug: NEW_SLUG,
    sizes: SIZES_LABEL,
    seoTitle: formatMetaTitle(SEO_TITLE),
    seoDescription: SEO_DESCRIPTION,
    seoKeywords: SEO_KEYWORDS,
    description: payload.description,
    detailSections: payload.detailSections,
    unitConfigs,
    heroTitle: BANNER_HERO_TITLE,
    publicDisplayName: BANNER_HERO_TITLE,
    faqs: mergeFaqs(existing.faqs, defaults, importedFaqs),
  };

  const addPrevious = new Set([...(existing.previousSlugs || []), LOOKUP_SLUG, oldSlug].filter(Boolean));

  await Project.updateOne(
    { _id: existing._id },
    {
      $set: update,
      $addToSet: { previousSlugs: { $each: [...addPrevious] } },
    },
  );

  console.log(`Updated write-up for ${existing.name}`);
  console.log(`Slug: ${oldSlug} → ${NEW_SLUG}`);
  console.log(`URL: /projects/devanahalli/${NEW_SLUG}`);
  console.log(`FAQs: ${beforeFaqs} existing + ${importedFaqs.length} from doc → ${update.faqs.length} total`);
  console.log(`SEO keywords: ${SEO_KEYWORDS.length}`);
  console.log(`Sizes: ${SIZES_LABEL}`);
  console.log(`Unit configs: ${unitConfigs.length} (4 BHK villa types)`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
