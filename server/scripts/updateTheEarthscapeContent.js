/**
 * Apply The Earthscape write-up from Google Doc (SEO + detail sections + FAQs).
 *
 * Usage (from server/): node scripts/updateTheEarthscapeContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('../lib/parseGoogleDocWriteup');

const SLUG = 'the-earthscape';
const DOC_URL =
  'https://docs.google.com/document/d/12BlNvUnG6J3KUOIA9XBRS4ROjLLzuVCL98WKZAm4av4/edit';

async function main() {
  await connectDB();

  const existing = await Project.findOne({ slug: SLUG }).select('_id name slug').lean();
  if (!existing) {
    console.error(`Project not found: ${SLUG}`);
    process.exit(1);
  }

  const imported = await importGoogleDocWriteup(DOC_URL);
  const { docId: _docId, slug: _slug, slugUrl: _slugUrl, ...payload } = imported;

  await Project.updateOne({ _id: existing._id }, { $set: payload });
  console.log(`Updated write-up for ${existing.name} (${SLUG})`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
