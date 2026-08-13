/**
 * Apply DSR EVOQ write-up from Google Doc (SEO + sections + merge FAQs).
 *
 * Usage (from server/): node scripts/updateDsrEvoqContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');
const { formatMetaTitle } = require('../lib/formatMetaTitle');

const SLUG = 'dsr-evoq';
const DOC_URL =
  'https://docs.google.com/document/d/19Iaha_62CLHl2i-2EKmJMG-7Cgl28Hjb6JWYBhT3kQg/edit';

const BANNER_HERO_TITLE =
  'DSR EVOQ by DSR GROUP in Hopefarm near Whitefield Bangalore | Details | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location';

/** From doc “Keywords Section please add” — only these, not auto-extracted bold phrases. */
const SEO_KEYWORDS = [
  'Spacious 4bhk flats in DSR EVOQ for sale near Manipal Hospital Whitefield',
  '3bhk flats for sale in DSR EVOQ Vydehi School of Excellence',
  'Buy 2bhk flats in DSR EVOQ near ITPL Bus Stop',
  'Luxury 3 bhk flats for sale at DSR EVOQ near The Whitefield Arms restaurants',
  '2bhk,3bhk and 4bhk apartments for sale at DSR EVOQ by DSR GROUP in Whitefield Bangalore',
  'Premium 3bhk flats for sale at DSR EVOQ near Forum neighborhood Greens Whitefield',
  'Buy Premium 3bhk flats at DSR EVOQ in Glentree Academy Bangalore',
  'DSR EVOQ 2bhk Floor Plan',
  'DSR EVOQ Price',
  'DSR EVOQ Address',
  'DSR EVOQ Location',
  'DSR EVOQ Amenities',
  'DSR EVOQ New Launch in Hopefarm Whitefield Bangalore',
];

const UNIT_SECTION = {
  title: 'Pricing and Plans',
  lead: 'DSR EVOQ — 2, 3 & 4 BHK Apartments in Hopefarm, Whitefield',
  body: `DSR EVOQ offers premium **2 BHK, 3 BHK, and 4 BHK** apartments across three towers on 8 acres near Hopefarm, Whitefield. Unit sizes range from approximately **1,227 sq. ft. to 2,362 sq. ft.**, with layouts designed for natural light, ventilation, and modern family living.

**Indicative unit sizes & prices**

• 2 BHK — 1,227 sq. ft. — from **₹1.37 Cr Onwards**
• 3 BHK Compact — 1,560 sq. ft. — from **₹1.79 Cr Onwards**
• 3 BHK Large — 1,719 sq. ft. — from **₹1.96 Cr Onwards**
• 3 BHK Corner — 1,978 sq. ft. — from **₹2.28 Cr Onwards**
• 4 BHK — 2,362 sq. ft. — from **₹2.71 Cr Onwards**

Possession is expected around **2028**. Confirm the latest cost sheet, floor plans, and offers with Propz during your site visit.`,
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

  const existing = await Project.findOne({ slug: SLUG });
  if (!existing) {
    console.error(`Project not found: ${SLUG}`);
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
  if (!payload.detailSections.unitConfiguration?.body) {
    payload.detailSections.unitConfiguration = UNIT_SECTION;
  }

  const defaults = buildDefaultFaqs(existing.toObject());
  const beforeFaqs = Array.isArray(existing.faqs) ? existing.faqs.length : 0;

  const update = {
    seoTitle: formatMetaTitle(BANNER_HERO_TITLE),
    seoDescription: payload.seoDescription,
    seoKeywords: SEO_KEYWORDS,
    description: payload.description,
    detailSections: payload.detailSections,
    heroTitle: BANNER_HERO_TITLE,
    publicDisplayName: BANNER_HERO_TITLE,
    faqs: mergeFaqs(existing.faqs, defaults, importedFaqs),
  };

  await Project.updateOne({ _id: existing._id }, { $set: update });
  console.log(`Updated write-up for ${existing.name} (${SLUG})`);
  console.log(`FAQs: ${beforeFaqs} existing + ${importedFaqs.length} from doc → ${update.faqs.length} total`);
  console.log(`SEO keywords: ${update.seoKeywords?.length || 0}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
