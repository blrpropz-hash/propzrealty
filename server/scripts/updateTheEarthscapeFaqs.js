/**
 * Merge FAQ add-ons for The Earthscape (keeps existing FAQs).
 *
 * Usage (from server/): node scripts/updateTheEarthscapeFaqs.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');

const SLUG = 'the-earthscape';

const FAQ_ADDONS = [
  {
    question: 'How can I book a site visit for The Earthscape?',
    answer:
      'Visit the official project page and click "Book a Site Visit" or "Contact Us". The sales team will schedule a convenient date and time for your visit. Propz coordinates your visit and shares brochure or cost sheet links when you enquire. See also floor plans & pricing and location & map.',
  },
  {
    question: 'Can I compare The Earthscape with other projects in Whitefield?',
    answer:
      'Yes. In fact, comparing projects before making a purchase decision is highly recommended. You can evaluate The Earthscape against other premium residential developments in Whitefield and the Whitefield–Sarjapur corridor based on factors such as location, builder reputation, floor plans, amenities, open spaces, connectivity, pricing, construction quality, and future appreciation potential. Compare on Propz to review price, configuration, and possession. See also similar projects and Compare tool.',
  },
  {
    question: 'What is the starting price of The Earthscape?',
    answer:
      'The latest available pricing indicates that The Earthscape by Bricks & Milestones starts at approximately ₹1.84–₹1.89 Crore for a 3 BHK apartment of around 1,844–1,854 sq. ft. Prices vary based on tower, floor, view, and unit size.',
  },
  {
    question: 'Which unit configurations are available at The Earthscape?',
    answer:
      'The Earthscape by Bricks & Milestones offers a range of spacious luxury apartments designed for families seeking larger living spaces. The project features the following configurations: 3 BHK, 3 BHK Plus (Luxe), 3.5 BHK, 4 BHK, and 4 BHK Duplex apartments. Unit sizes range from approximately 1,800 sq. ft. to 3,400 sq. ft. See the unit configuration section for sizes, indicative pricing, and floor plan access.',
  },
  {
    question: 'When is possession expected for The Earthscape?',
    answer:
      'The Earthscape by Bricks & Milestones is currently under construction, and the RERA possession date is August 2030. Some project marketing materials mention possession from 2029 onwards, while independent property portals list August 2030 as the official RERA-compliant possession timeline. Confirm the latest construction updates for the most accurate handover timeline.',
  },
  {
    question:
      'How close is The Earthscape to Windmills Craftworks and Biergarten Whitefield?',
    answer:
      'The Earthscape offers luxury 3 BHK flats for sale near Windmills Craftworks and Biergarten Whitefield, two of Bengaluru’s most popular lifestyle and dining destinations. Located in the rapidly developing Gunjur–Whitefield corridor, the project provides excellent connectivity to Whitefield’s entertainment hubs, premium restaurants, shopping centres, and IT parks, making it an ideal choice for modern urban living.',
  },
  {
    question:
      'Is The Earthscape a good option for families looking for homes near Vydehi Hospital Whitefield Bangalore?',
    answer:
      'Yes, The Earthscape is an excellent choice for families seeking luxury 3 BHK flats for sale near Vydehi Hospital Whitefield Bangalore. The project enjoys seamless access to reputed healthcare facilities, educational institutions, and employment hubs. Its spacious residences, green open spaces, and premium amenities offer a comfortable and convenient lifestyle for families of all sizes.',
  },
];

function mergeFaqs(existingFaqs, importedFaqs) {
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
  for (const row of importedFaqs || []) push(row);

  return merged.slice(0, 20);
}

async function main() {
  await connectDB();

  const existing = await Project.findOne({ slug: SLUG });
  if (!existing) {
    console.error(`Project not found: ${SLUG}`);
    process.exit(1);
  }

  const before = Array.isArray(existing.faqs) ? existing.faqs.length : 0;
  const faqs = mergeFaqs(existing.faqs, FAQ_ADDONS);

  await Project.updateOne({ _id: existing._id }, { $set: { faqs } });
  console.log(`Updated ${existing.name} (${SLUG})`);
  console.log(`FAQs: ${before} existing + ${FAQ_ADDONS.length} add-ons → ${faqs.length} total`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
