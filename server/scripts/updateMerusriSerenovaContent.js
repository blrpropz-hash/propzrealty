/**
 * Apply Merusri Serenova write-up from Google Doc (SEO slug, keywords, sections + FAQs).
 *
 * Usage (from server/): node scripts/updateMerusriSerenovaContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');
const { formatMetaTitle } = require('../lib/formatMetaTitle');
const { mergeProjectFaqsForImport } = require('../lib/mergeProjectFaqs');

const LOOKUP_SLUG = 'merusri-serenova-plots';
const NEW_SLUG = 'gated-community-plots-for-sale-merusri-serenova-devanahalli-bangalore';
const DOC_URL =
  'https://docs.google.com/document/d/1FAaVTvoYYYDTtTbsamK0oVJIHF0jjdkz6rCv1V298_w/edit';

const BANNER_HERO_TITLE =
  'Merusri Serenova By Merusri Developers near Devanahalli Bangalore | Price | Floor Plans | Photos | Master Plan | Brochure | Amenities | Location';

const SEO_TITLE = 'Gated Community Plots for Sale in Merusri Serenova Devanahalli | Propz Realty';
const SEO_DESCRIPTION =
  'Explore gated community plots for sale at Merusri Serenova, Margondanahalli Devanahalli Bangalore. Check price, plot sizes, amenities, location, details and reviews by Propz Realty.';

const SEO_KEYWORDS = [
  'Gated community plots by Merusri Serenova in Margondanahalli Bangalore',
  'Premium villa plots for sale in Merusri Serenova near Devanahalli Bangalore',
  'Feature rich gated community in Merusri Serenova in Devanahalli',
  'Bungalow-sized plots for sale in Merusri Serenova in Devanahalli',
  'Gated community plots at Merusri Serenova in Airport KIA shuttle access',
  'Bungalow sized villa plots in Merusri Serenova near Manipal Hospital Hebbal',
  'Gated community plots in Merusri Serenova near Jakkur Lake',
  'Merusri Serenova RERA PRM/KA/RERA/1251/446/PR/250101/008100',
  'Merusri Serenova immediate registration plots',
  'Merusri Developers plotted developments Devanahalli',
];

const UNIT_SECTION = {
  title: 'Floor Plans and Pricing',
  lead: 'Merusri Serenova — Premium Gated Community Plots in Devanahalli',
  body: `Merusri Serenova offers **175 premium bungalow-sized plots** in a feature-rich gated community at Margondanahalli, Devanahalli. East and west facing plots are available for buyers who want to build customised villas in a low-density, future-ready layout.

**Indicative plot pricing**

• East Facing Plot — various sizes — from **₹6,800/sq.ft**
• West Facing Plot — various sizes — pricing on request

**Immediate registration** is available. Confirm the latest cost sheet, plot availability, and facing options with Propz during your site visit.`,
};

const ABOUT_SECTION = {
  title: 'Project Details on Merusri Serenova Gated Community Plots near Devanahalli Bangalore',
  lead: 'Experience Elegance Beyond Expectations',
  body: `**Merusri Serenova new launch in Devanahalli** is a well-planned residential site and **featured gated community plots in Devanahalli Bangalore**. This project is for homebuyers who prefer a spacious, open, and quiet living environment — with sprawling bungalow-sized plots on the outskirts of Bangalore where you can build a customised home in a future-ready landscape.

Located at Margondanahalli, Devanahalli, Merusri Serenova is a fully gated community with lifestyle amenities and leisure areas designed to promote wellness, leisure, and socialising for neighbourhood communities.

Strategically spread across the site, Merusri Serenova is well connected to major employment zones and social infrastructure. Residents have access to hospitals such as **Aster CMI Hospital**, **Airport KIA shuttle services**, **restaurants in Esteem Mall**, and parks at **Hebbur Lake** and **Jakkur Lake**.

**Merusri Serenova price** — one of the high-potential corridors for investment and end-use buyers in North Bangalore.`,
};

const AMENITIES_SECTION = {
  title: 'Amenities & Lifestyle',
  lead: 'Exceptional Amenities, Extraordinary Lifestyle',
  body: `The community features **Merusri Serenova amenities** designed to facilitate a balanced lifestyle within the **gated complex**. Residents can take advantage of **professionally designed landscaped avenue trees**, a children's park, and walking trails for outdoor activity and wellness.

The project also includes an active sports court and fitness centre in a modern **community centre** for social events, workshops, and group activities. **24/7 security** provides a secure, comfortable, and family-friendly environment for all ages.`,
};

const LOCATION_SECTION = {
  title: 'Location & Neighbourhood',
  lead: 'A Prime Address with Seamless Access',
  body: `Merusri Serenova is strategically located in **Margondanahalli, Devanahalli**, and well-connected to major educational centres, hospitals, and transportation hubs across North Bangalore.

Families benefit from proximity to reputed schools such as **Canadian International School** and **Vidyashilp Academy**. Healthcare needs are served by **Aster CMI Hospital**, while **Airport KIA shuttle access** makes travel more effortless. For daily commuting, the project is also well-connected to **Yelahanka Railway Junction**.

The location is just **5 minutes from Prestige Marigold** — a strong anchor for long-term appreciation in this growth corridor.`,
};

const DEVELOPER_SECTION = {
  title: 'About Merusri Developers',
  body: `**Merusri Developers** is a highly reputed real estate development firm based in Bengaluru, known for thoughtfully planned residential communities and quality construction. The developer focuses on gated villa and plotted developments in growth corridors such as Devanahalli and North Bangalore.

Merusri Serenova reflects the builder's emphasis on spacious plotted layouts, timely delivery, and customer-focused design — making it a strong option for end-users and long-term investors exploring North Bangalore.`,
};

const ADDON_FAQS = [
  {
    question: 'What does the gated community have in Merusri Serenova?',
    answer:
      'Gated community plots in Merusri Serenova are located close to Hebbal Lake Park, feature modern amenities, and are aimed at providing both security and a modern way of life. The project has landscaped gardens, a clubhouse, jogging tracks, children\'s play areas and recreational spaces — along with 24/7 security for residents.',
  },
];

function fixSpacing(text) {
  return String(text || '')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, "'")
    .replace(/\*\*\s+/g, '**')
    .replace(/\s+\*\*/g, '**')
    .replace(/\*{3,}/g, '')
    .replace(/\bof([A-Z])/g, 'of $1')
    .replace(/\bby([A-Z])/g, 'by $1')
    .replace(/\bin([A-Z])/g, 'in $1')
    .replace(/\|\s*/g, ' | ')
    .replace(/\s+\|\s+/g, ' | ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanBody(text) {
  return fixSpacing(String(text || ''))
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^\*+$/.test(line))
    .join('\n\n');
}

function normalizeImportedFaqs(faqs) {
  return (faqs || []).map((row) => {
    let question = fixSpacing(row.question).replace(/^(?:FAQ\s*)?\d+[.:]\s*/i, '').replace(/^Q\s*\d+[.:]\s*/i, '');
    question = question.replace(/^uestion\s*\d+[.:]\s*/i, '');
    if (question && !question.endsWith('?')) question = question.replace(/\.$/, '') + '?';
    return { question, answer: cleanBody(row.answer) };
  });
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

  const aboutRaw = payload.detailSections?.about || {};
  const aboutBodyRaw = String(aboutRaw.body || '');
  const aboutFromDoc = cleanBody(aboutBodyRaw.split(/Merusri Serenova Amenities/i)[0] || '');

  const description = cleanBody(payload.description) || ABOUT_SECTION.body.split('\n\n')[0];

  const mergedAddonFaqs = [
    ...normalizeImportedFaqs(importedFaqs),
    ...ADDON_FAQS,
  ];

  const beforeFaqs = Array.isArray(existing.faqs) ? existing.faqs.length : 0;
  const oldSlug = String(existing.slug || LOOKUP_SLUG).trim();
  const projectForFaqs = { ...existing.toObject(), sizes: existing.sizes || 'Premium Plots' };
  const mergedFaqs = mergeProjectFaqsForImport(projectForFaqs, mergedAddonFaqs);

  payload.detailSections = {
    ...payload.detailSections,
    about: {
      title: fixSpacing(aboutRaw.title) || ABOUT_SECTION.title,
      lead: fixSpacing(aboutRaw.lead) || ABOUT_SECTION.lead,
      body: aboutFromDoc && !/Merusri Serenova Amenities/i.test(aboutFromDoc) ? aboutFromDoc : ABOUT_SECTION.body,
    },
    unitConfiguration: UNIT_SECTION,
    amenities: AMENITIES_SECTION,
    location: LOCATION_SECTION,
    developer: DEVELOPER_SECTION,
    faq: {
      intro: 'FAQs on Merusri Serenova Plots, Location & Connectivity',
    },
    expertOpinion: {
      title: 'Expert Opinion',
      body: `Merusri Serenova suits buyers looking for **bungalow-sized plots** in a **gated community** at Margondanahalli, Devanahalli — with **175 plots**, east/west facing options, and **immediate registration**. Verify the latest per-sq.ft rate, plot size, and facing on your Propz site visit.

Compared with high-rise options, Serenova offers land ownership and villa-building flexibility in a growth corridor near Prestige Marigold and key North Bangalore connectors. Cross-check daily commute and infrastructure timelines against your lifestyle before shortlisting.`,
    },
  };

  const addPrevious = new Set([...(existing.previousSlugs || []), LOOKUP_SLUG, oldSlug].filter(Boolean));

  await Project.updateOne(
    { _id: existing._id },
    {
      $set: {
        slug: NEW_SLUG,
        seoTitle: formatMetaTitle(SEO_TITLE),
        seoDescription: SEO_DESCRIPTION,
        seoKeywords: SEO_KEYWORDS,
        description,
        detailSections: payload.detailSections,
        heroTitle: BANNER_HERO_TITLE,
        publicDisplayName: BANNER_HERO_TITLE,
        faqs: mergedFaqs,
        developer: existing.developer || 'Merusri Developers',
        builder: existing.builder || 'Merusri Developers',
      },
      $addToSet: { previousSlugs: { $each: [...addPrevious] } },
    },
  );

  console.log(`Updated write-up for ${existing.name}`);
  console.log(`Slug: ${oldSlug} → ${NEW_SLUG}`);
  console.log(`URL: /projects/devanahalli/${NEW_SLUG}`);
  console.log(
    `FAQs: replaced ${beforeFaqs} old → ${mergedFaqs.length} total (8 standard + ${mergedFaqs.length - 8} add-ons)`,
  );
  console.log(`SEO keywords: ${SEO_KEYWORDS.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
