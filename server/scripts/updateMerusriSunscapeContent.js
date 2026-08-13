/**
 * Apply Merusri Sunscape write-up from Google Doc (SEO slug, keywords, sections + FAQs).
 *
 * Usage (from server/): node scripts/updateMerusriSunscapeContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');
const { formatMetaTitle } = require('../lib/formatMetaTitle');
const { projects: researchedUnits } = require('../data/projectUnitConfigs');
const { normalizeUnitRow } = require('./unitConfigHelpers');

const LOOKUP_SLUG = 'merusri-sunscape';
const NEW_SLUG = '3bhk-4bhk-villas-for-sale-merusri-sunscape-devanahalli-bangalore';
const DOC_URL =
  'https://docs.google.com/document/d/1zY9i2HgaA1LzHZd9M0qPyZatyvZid1wz0nkczkjHZrg/edit';

const BANNER_HERO_TITLE =
  'Merusri Sunscape By Merusri Developers near Devanahalli Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location';

const SEO_TITLE = 'Buy 3BHK and 4BHK Villas at Merusri Sunscape Devanahalli | Propz Realty';
const SEO_DESCRIPTION =
  'Explore 3BHK and 4BHK gated community villas for sale at Merusri Sunscape, Devanahalli North Bangalore. Check price, floor plans, amenities, location, details and reviews by Propz Realty.';

const SEO_KEYWORDS = [
  '3bhk villas for sale at Merusri Sunscape Devanahalli',
  '4bhk villas for sale at Merusri Sunscape North Bangalore',
  'Gated community villas Merusri Sunscape IVC Road',
  'Merusri Sunscape floor plans and pricing',
  'Merusri Sunscape amenities and clubhouse',
  'Merusri Sunscape location near Devanahalli',
  'Merusri Sunscape RERA PRM/KA/RERA/1251/446/PR/250301/008500',
  'Merusri Sunscape possession within 3 years',
  'Merusri Developers villa projects North Bangalore',
  'Merusri Sunscape brochure',
];

const UNIT_SECTION = {
  title: 'Floor Plans and Pricing',
  lead: 'Merusri Sunscape — 3 & 4 BHK Villas in Devanahalli, North Bangalore',
  body: `Merusri Sunscape offers exclusive **3 BHK and 4 BHK villas** in a low-density gated community on IVC Road, Devanahalli, North Bangalore. Villa sizes range from approximately **2,410 sq.ft. to 3,850 sq.ft.**, designed for spacious family living with private gardens and premium finishes.

**Indicative villa sizes & prices**

• 3 BHK Row Villa (G+1) — 2,410 sq.ft. — from **₹2.49 Cr Onwards**
• 4 BHK Row Villa (G+2) — 3,676 sq.ft. — from **₹3.67 Cr Onwards**
• 4 BHK Twin Villa (G+2) — 3,850 sq.ft. — from **₹3.85 Cr Onwards**

Possession is expected **within 3 years**. Confirm the latest cost sheet, floor plans, and offers with Propz during your site visit.`,
};

const DEVELOPER_SECTION = {
  title: 'About Merusri Developers',
  body: `**Merusri Developers** is a fast-growing real estate firm based in Bengaluru, known for thoughtfully planned residential communities and quality construction. The developer focuses on gated villa and plotted developments in growth corridors such as Devanahalli and North Bangalore.

Merusri Sunscape reflects the builder's emphasis on low-density living, timely delivery, and customer-focused design — making it a strong option for end-users and long-term investors exploring North Bangalore.`,
};

const { mergeProjectFaqsForImport } = require('../lib/mergeProjectFaqs');

function fixSpacing(text) {
  return String(text || '')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/\bof([A-Z])/g, 'of $1')
    .replace(/\bby([A-Z])/g, 'by $1')
    .replace(/\bin([A-Z])/g, 'in $1')
    .replace(/\|\s*/g, ' | ')
    .replace(/\s+\|\s+/g, ' | ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanBody(text) {
  return fixSpacing(String(text || '').replace(/\*\*\s+/g, '**').replace(/\s+\*\*/g, '**'));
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

  const about = payload.detailSections?.about || {};
  const amenities = payload.detailSections?.amenities || {};
  const location = payload.detailSections?.location || {};

  payload.detailSections = {
    ...payload.detailSections,
    about: {
      title:
        fixSpacing(about.title) ||
        'Project Details on Merusri Sunscape Villas by Merusri Developers near Devanahalli Bangalore',
      lead: fixSpacing(about.lead) || 'An Iconic Villa Community in North Bangalore',
      body: cleanBody(about.body),
    },
    unitConfiguration: UNIT_SECTION,
    amenities: {
      title: fixSpacing(amenities.title?.replace(/:$/, '')) || 'Amenities & Lifestyle',
      lead: fixSpacing(amenities.lead) || 'Exceptional Amenities, Extraordinary Lifestyle',
      body: cleanBody(amenities.body),
    },
    location: {
      title: fixSpacing(location.title) || 'Location & Neighbourhood',
      lead: fixSpacing(location.lead) || 'Prime Location, Vibrant Neighborhood',
      body: cleanBody(
        (location.body || '')
          .split('\n\n')
          .filter((p) => !/^Merusri Developers/i.test(p.replace(/\*\*/g, '').trim()))
          .join('\n\n'),
      ),
    },
    developer: DEVELOPER_SECTION,
    faq: {
      intro: 'FAQs on Merusri Sunscape Floor Plans, Location & Connectivity',
    },
    expertOpinion: {
      title: 'Expert Opinion',
      body: `Merusri Sunscape suits buyers looking for a **low-density villa community** on IVC Road with **3 and 4 BHK** options from **₹2.49 Cr onwards**. Verify the latest cost sheet, facing, and possession timeline on your Propz site visit.

Compared with larger villa townships, Sunscape offers a boutique 76-villa layout — ideal for families who want privacy and long-term appreciation in North Bangalore. Cross-check metro/BMTC connectivity and daily conveniences against your commute before shortlisting.`,
    },
  };

  const descriptionParts = [
    cleanBody(payload.description),
    cleanBody(about.body)?.split('\n\n')[0],
  ].filter(Boolean);
  const description =
    descriptionParts.find((p) => p.length > 80 && !/^introduction/i.test(p)) ||
    cleanBody(about.body)?.split('\n\n')[0] ||
    cleanBody(payload.description);

  const unitConfigs = (researchedUnits[LOOKUP_SLUG] || researchedUnits[NEW_SLUG] || []).map((row) =>
    normalizeUnitRow(row),
  );

  const beforeFaqs = Array.isArray(existing.faqs) ? existing.faqs.length : 0;
  const oldSlug = String(existing.slug || LOOKUP_SLUG).trim();
  const projectForFaqs = { ...existing.toObject(), sizes: '3, 4 BHK Villas' };
  const mergedFaqs = mergeProjectFaqsForImport(projectForFaqs, importedFaqs);

  const update = {
    slug: NEW_SLUG,
    seoTitle: formatMetaTitle(SEO_TITLE),
    seoDescription: SEO_DESCRIPTION,
    seoKeywords: SEO_KEYWORDS,
    description,
    detailSections: payload.detailSections,
    unitConfigs: unitConfigs.length ? unitConfigs : existing.unitConfigs,
    heroTitle: BANNER_HERO_TITLE,
    publicDisplayName: BANNER_HERO_TITLE,
    faqs: mergedFaqs,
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
  console.log(`URL: /projects/north-bangalore/${NEW_SLUG}`);
  console.log(`FAQs: replaced ${beforeFaqs} old → ${mergedFaqs.length} total (8 standard + ${mergedFaqs.length - 8} add-ons)`);
  console.log(`SEO keywords: ${SEO_KEYWORDS.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
