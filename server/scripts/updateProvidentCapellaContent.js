/**
 * Apply Provident Capella write-up from Google Doc (SEO, sections + FAQs).
 *
 * Usage (from server/): node scripts/updateProvidentCapellaContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');
const { formatMetaTitle } = require('../lib/formatMetaTitle');
const { mergeProjectFaqsForImport } = require('../lib/mergeProjectFaqs');

const LOOKUP_SLUG = 'provident-capella';
const NEW_SLUG =
  'provident-capella-1bhk-2bhk-3bhk-apartments-on-soukya-road-whitefield-bangalore';
const DOC_URL =
  'https://docs.google.com/document/d/1hm08JQEt1tBN5C2Ov6kUpOoUFlxdZtBckwORH0CtwgE/edit';

const BANNER_HERO_TITLE =
  'Provident Capella by Provident Housing Limited near Whitefield, Bangalore | Details | Reviews | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location';

const SEO_TITLE = 'Spacious 1, 2 & 3 BHK Apartments Soukya Road | Provident Capella';
const SEO_DESCRIPTION =
  'Provident Capella – 1, 2 & 3 BHK apartments on Soukya Road, Whitefield. 7 towers, 764 units, Yengage kids zone, 25+ amenities. Check floor plans, amenities, location advantages, master plan, and FAQs. Book a free site visit with Propz Realty.';

const SEO_KEYWORDS = [
  'Provident Capella Soukya Road Whitefield',
  '1 BHK 2 BHK 3 BHK apartments near ITPL',
  'Pods apartments Provident Capella Kadugodi',
  'Yengage kids zone apartments Whitefield',
  'Under construction apartments near Whitefield',
  'Spacious 2 BHK apartments near Whitefield 879 sq ft',
  '1 BHK near Whitefield Provident Capella',
  'Apartments for IT professionals Whitefield IT Corridor',
  'Provident Housing Soukya Road Bangalore',
  'Provident Capella RERA PRM/KA/RERA/1250/304/PR/190606/002596',
  'Provident Capella floor plan price',
  'Provident Capella amenities Boomerang Library of Sports',
  'Hopefarm Junction metro apartments',
  'Bangalore International Academy near apartments',
];

const UNIT_SECTION = {
  title: 'Floor Plans and Pricing',
  lead: 'Provident Capella — Studio, 1, 2 & 3 BHK on Soukya Road, Whitefield',
  body: `Provident Capella offers **Pods, 1 BHK, 2 BHK, and 3 BHK** homes across seven towers on 6 acres on Soukya Road, Whitefield — a rare four-configuration lineup in this neighbourhood.

**Indicative unit sizes & prices**

• Pods — 428 sq. ft. — from **₹36.5 Lacs Onwards**
• 1 BHK — 568 sq. ft. — from **₹48.3 Lacs Onwards**
• 2 BHK — 879 sq. ft. — from **₹74.8 Lacs Onwards**
• 3 BHK — 1,106 sq. ft. — from **₹94 Lacs Onwards**

**Pricing note:** Basic price, legal charges, clubhouse charges and BESCOM charges are included. Maintenance and preferred location charges are extra. GST, stamp duty and property registration are extra as per government norms. Prices are indicative — contact Propz for current pricing and inventory.

**RERA:** Phase 1 (Towers T2, T3, T4, T5) — PRM/KA/RERA/1250/304/PR/190606/002596 | Phase 2 (Towers T1, T6, T7) — PRM/KA/RERA/1250/304/PR/190719/002702

Tower 7 is the Pod tower reserved for co-living managed by an independent operator — an investment-for-rental product, not personal residence. Towers T1–T6 contain 1, 2 and 3 BHK homes for personal occupation.`,
};

const ABOUT_SECTION = {
  title:
    'Project Details of Provident Capella luxury 1, 2 & 3 BHK Apartments on Soukya Road, Whitefield, Bangalore',
  lead: 'Homes Built Around How Your Children Live — Minutes from ITPL, Whitefield',
  body: `There's a specific kind of parent who gets excited about **Provident Capella**. It's the one who's tired of apartments that are technically family-friendly but practically built for adults. Provident Housing set out to design something different here — a 6-acre residential community on **Soukya Road, Whitefield**, built around a concept they call **Yengage**: homes that genuinely engage kids. Seven towers (B+2P+11 floors), 764 units, and one of the most unusual amenity programmes you'll find in East Bangalore apartments in this price range.

This is a four-configuration project — **Studio and spacious 1 BHK, 2 BHK, and 3 BHK** — which is genuinely rare in this neighbourhood. Most under-construction apartments near Whitefield stick to 2 and 3 BHK and call it a day. **Provident Capella** caters to a much broader band: solo IT professionals wanting a compact footprint, couples buying their first home, families, and investors looking for yield-friendly sizing.

The address is worth pausing on. Soukya Road, Bengaluru 562114 sits in the Kadugodi belt — the quieter pocket of the **Whitefield IT Corridor** where land was available and pricing remained accessible. Bangalore International Academy is just 1 km from the gate. ITPL is 7 km out, about 15 minutes on a clear run. For IT professionals looking for apartments near ITPL without paying the premium of inner Whitefield or Brookefield, this location makes practical sense. The upcoming metro station at Hopefarm Junction is 6 km / 12 minutes, which when operational will change the commute equation significantly for residents.

The project is RERA-registered in two phases. With possession from 2024 onwards, the project is in advanced stages and site visits reveal the extent of the community as built.`,
};

const AMENITIES_SECTION = {
  title: 'Amenities & Lifestyle',
  lead: 'Every Amenity, Every Convenience at Provident Capella',
  body: `Here's what **Capella's amenity** programme has done differently — it was developed by someone who cares about how kids spend their day, not just how the same will look on a sales brochure. It is called **Yengage** and the highlight is **Boomerang — The Library of Sports**: a kid's equipment lending library with drones, robots, BMX bikes, skateboards and big toy houses — rent what you like, return when done.

**KnowHow** is the clubhouse tutoring zone with e-tuition options. The Children's Gym has wall climbing, monkey bars and tunnels. There's a Jamming Room, Crèche, Fresh Air Tower and wearable safety devices for children — part of 25+ sports and lifestyle amenities across 6 acres.

On the adult side, the **Culture Club** includes a swimming pool with kids' pool, adult gym, library, multipurpose hall, guest rooms, barbeque counter and open-air theatre. Outdoors: tennis court, multi-court, kabaddi court, meditation pavilion, yoga lawn, party lawn, jogging track, cricket practice pitch, aroma garden, herb garden and EV charging points.

Specifications include Mitsubishi Electric touch-free elevators, Yale locks, Kajaria vitrified tiles, Berger paints, Schneider Electric switches and Queo sanitary ware.`,
};

const LOCATION_SECTION = {
  title: 'Location & Neighbourhood',
  lead: 'Surrounded by Convenience, Defined by Connectivity',
  body: `**Soukya Road** sits in the Kadugodi micro-market — the quieter eastern fringe of the Whitefield IT Corridor. ITPL, East Bangalore's biggest IT park with more than 4 lakh employees, is just **7 km / ~15 minutes**. The upcoming **Hopefarm Junction metro station** is **6 km** away. KR Puram Railway Station is **15 km (~30 mins)**. Kempegowda International Airport is **39 km (~50 minutes)**.

The **Satellite Town Ring Road (STRR)** linkage improves connectivity across Tumkur Road, Hosur Road, Bellary Road, Old Madras Road and the NICE Road corridor — valuable for professionals who work across multiple tech parks.

**Bangalore International Academy** is under 1 km. **Winmore Academy** is 8 km (preferential admissions tie-up for residents). Hospitals include Sri Satya Sai General Hospital (8 km) and Columbia Asia Hospital (9 km). Retail: Ascendas Park Square Mall and Forum Neighbourhood Mall (8–9 km); Phoenix Market City and VR Bengaluru (~12 km).`,
};

const DEVELOPER_SECTION = {
  title: 'About Provident Housing Limited',
  body: `**Provident Housing** is a wholly owned subsidiary of **Puravankara Projects Limited**, one of the top listed real estate groups in India with decades of presence in Bengaluru. Provident is the premium-affordable housing arm — quality homes without full luxury pricing.

Capella on Soukya Road — with Mitsubishi elevators and Queo fittings in a 2 BHK from **₹74.8 Lacs onwards** — offers a strong spec-to-price ratio compared to apartments around Kadugodi or Brookefield. The group has received industry recognition including Best Brand of the Year Award 2015; Capella benefits from Provident's delivery track record in Bangalore and Chennai.`,
};

const ADDON_FAQS = [
  {
    question: 'Where is Provident Capella located?',
    answer:
      'The project is on Soukya Road, Bengaluru 562114 in the Kadugodi belt of Whitefield. ITPL is ~7 km / 15 min. Hopefarm Junction metro station is ~6 km. KR Puram Railway Station is ~15 km. A practical address for IT professionals along the Whitefield IT Corridor — quieter than inner Whitefield yet well connected.',
  },
  {
    question: 'What configurations and prices are available at Provident Capella?',
    answer:
      'Pods (428 sq. ft. from ₹36.5 Lacs), 1 BHK (568 sq. ft. from ₹48.3 Lacs), 2 BHK (879 sq. ft. from ₹74.8 Lacs) and 3 BHK (1,106 sq. ft. from ₹94 Lacs). Basic price, legal, clubhouse and BESCOM charges included; maintenance, PLC, GST, stamp duty and registration extra. Contact Propz for current stock and pricing.',
  },
  {
    question: 'What is the possession status for Provident Capella?',
    answer:
      'Possession from 2024 onwards per RERA. The project is registered and in advanced completion — Phase 1 (Towers T2–T5) and Phase 2 (Towers T1, T6, T7). Book a site visit with Propz to see current construction and handover status.',
  },
  {
    question: 'What is the Yengage concept at Provident Capella?',
    answer:
      'Yengage is Provident\'s kid-focused design approach: Boomerang Library of Sports (borrow drones, robots, BMX cycles), Adventure Bowl, Children\'s Gym, KnowHow e-tuition zone, Jamming Room, Crèche, Fresh Air Tower and child safety wearables — plus 25+ amenities and a Winmore Academy admissions tie-up.',
  },
];

function fixSpacing(text) {
  return String(text || '')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/\*\*\s+/g, '**')
    .replace(/\s+\*\*/g, '**')
    .replace(/^#+\s*/gm, '')
    .replace(/\bof([A-Z])/g, 'of $1')
    .replace(/\bby([A-Z])/g, 'by $1')
    .replace(/\bin([A-Z])/g, 'in $1')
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
    let question = fixSpacing(row.question)
      .replace(/^(?:FAQ\s*)?\d+[.:]\s*/i, '')
      .replace(/^Q\s*\d+[.:]\s*/i, '');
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

  const mergedAddonFaqs = [
    ...normalizeImportedFaqs(importedFaqs),
    ...ADDON_FAQS,
  ];

  const beforeFaqs = Array.isArray(existing.faqs) ? existing.faqs.length : 0;
  const oldSlug = String(existing.slug || LOOKUP_SLUG).trim();
  const projectForFaqs = {
    ...existing.toObject(),
    sizes: existing.sizes || 'PODS, 1, 2, 3 BHK',
    priceRange: existing.price || 'Rs. 36.5 Lacs Onwards',
    rera: existing.rera,
  };
  const mergedFaqs = mergeProjectFaqsForImport(projectForFaqs, mergedAddonFaqs);

  const description =
    cleanBody(payload.description) ||
    ABOUT_SECTION.body.split('\n\n')[0];

  payload.detailSections = {
    ...payload.detailSections,
    about: ABOUT_SECTION,
    unitConfiguration: UNIT_SECTION,
    amenities: AMENITIES_SECTION,
    location: LOCATION_SECTION,
    developer: DEVELOPER_SECTION,
    faq: {
      intro: 'FAQs on Provident Capella — Location, Pricing & Yengage',
    },
    expertOpinion: {
      title: 'Expert Opinion',
      body: `Provident Capella suits **families and IT professionals** who want **1–3 BHK options** (plus Pods) on **Soukya Road** with a genuine **kid-first amenity stack (Yengage)** — not just a standard clubhouse brochure. The **879 sq. ft. 2 BHK** and **568 sq. ft. 1 BHK** are strong for end-use and rental given **ITPL ~7 km** and schools under 1 km.

Verify **Tower 7 Pod/co-living rules**, latest **PLC and maintenance**, and **metro timeline at Hopefarm** on your Propz site visit before shortlisting against inner Whitefield projects.`,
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
        developer: existing.developer || 'Provident Housing Limited',
        builder: existing.builder || 'Provident Housing Limited',
      },
      $addToSet: { previousSlugs: { $each: [...addPrevious] } },
    },
  );

  console.log(`Updated write-up for ${existing.name}`);
  console.log(`Slug: ${oldSlug} → ${NEW_SLUG}`);
  console.log(`URL: /projects/whitefield/${NEW_SLUG}`);
  console.log(`FAQs: ${beforeFaqs} before → ${mergedFaqs.length} total after merge`);
  console.log(`SEO keywords: ${SEO_KEYWORDS.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
