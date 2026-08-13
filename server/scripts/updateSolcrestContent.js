/**
 * Apply Solcrest write-up from Google Doc (SEO + detail sections + merge FAQs).
 * Keeps existing DB FAQs and default template FAQs when adding doc FAQs.
 *
 * Usage (from server/): node scripts/updateSolcrestContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');

const LOOKUP_SLUG = 'solcrest-bricks-milestones';
const NEW_SLUG = 'bricks-and-milestones-solcrest-off-hennur-road-north-bangalore';
const DOC_URL =
  'https://docs.google.com/document/d/1rcZUmA3Er1V5eeCkclFLlrrSIEit2o_O7tuhlZNi1iA/edit';

const BANNER_HERO_TITLE =
  'Bricks and Milestones Solcrest off Hennur Road North Bangalore | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location';

/** Custom FAQ add-ons (merged with defaults — never removes existing). */
const FAQ_ADDONS = [
  {
    question: 'Where is Bricks and Milestones Solcrest located?',
    answer:
      'Bricks and Milestones Solcrest is a premium residential development located off Hennur Road in North Bangalore. The strategic location offers excellent connectivity to major IT hubs, educational institutions, healthcare centers, and entertainment destinations, making it an ideal choice for modern homebuyers.',
  },
  {
    question: 'What apartment configurations are available at Solcrest?',
    answer:
      'Homebuyers can choose from spacious and thoughtfully designed residences, including 3 and 4BHK flats for sale at Solcrest. The homes are designed to provide maximum comfort, natural light, ventilation, and functional living spaces for families.',
  },
  {
    question: 'Does Solcrest offer easy access to healthcare facilities?',
    answer:
      'Yes. The project is surrounded by reputed nearby multispeciality hospitals, ensuring residents have quick access to quality healthcare services and emergency medical support whenever required.',
  },
  {
    question: 'How is the connectivity from Solcrest to other parts of Bangalore?',
    answer:
      'Solcrest by Bricks and Milestones enjoys excellent connectivity through the closest Metro and BMTC connections. Residents can conveniently access key business districts, shopping centers, and transportation hubs across Bangalore.',
  },
  {
    question: 'What are the highlights of the Bricks and Milestones Solcrest 3BHK Floor Plan?',
    answer:
      'The Bricks and Milestones Solcrest 3BHK Floor Plan is designed to maximize space utilization, offering spacious living areas, modern kitchens, well-planned bedrooms, and ample natural ventilation to suit contemporary family lifestyles.',
  },
  {
    question: 'Is Solcrest suitable for investment and end-use purposes?',
    answer:
      'Yes. With its prime location, premium amenities, strong infrastructure growth, and proximity to schools, hospitals, and transit networks, Solcrest is well-suited for both end-users and long-term real estate investors.',
  },
  {
    question: 'Are there educational institutions near Solcrest?',
    answer:
      'Yes. The project is strategically located near several reputed schools and educational institutions in North Bangalore, making daily commuting convenient for families with school-going children.',
  },
  {
    question:
      'Is Solcrest the same project as the new launch of 3BHK apartments for sale in Solcrest Sarjapur Bangalore?',
    answer:
      'No. Bricks and Milestones Solcrest is located off Hennur Road in North Bangalore. Buyers should verify the exact project location, specifications, and configuration details before making a purchase decision, as project names and locations can sometimes be confused across different micro-markets.',
  },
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
    .replace(/\bby([A-Z])/g, 'by $1')
    .replace(/\bin([A-Z])/g, 'in $1')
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

  if (payload.detailSections?.about?.lead) {
    payload.detailSections.about.lead = fixSpacing(payload.detailSections.about.lead);
  }

  const oldSlug = String(existing.slug || LOOKUP_SLUG).trim();
  const update = {
    slug: NEW_SLUG,
    seoTitle: BANNER_HERO_TITLE,
    seoDescription: payload.seoDescription,
    seoKeywords: payload.seoKeywords,
    description: payload.description,
    detailSections: payload.detailSections,
    heroTitle: BANNER_HERO_TITLE,
    publicDisplayName: BANNER_HERO_TITLE,
  };

  const defaults = buildDefaultFaqs(existing.toObject());
  const docAndAddons = [...(importedFaqs || []), ...FAQ_ADDONS];
  update.faqs = mergeFaqs(existing.faqs, defaults, docAndAddons);
  console.log(`Merged FAQs: ${update.faqs.length} total (${FAQ_ADDONS.length} custom add-ons)`);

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
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
