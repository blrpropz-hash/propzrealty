/**
 * Upserts canonical project listings into MongoDB (slug = stable id for URLs).
 *
 * Usage (from server/): npm run seed:projects
 * Requires: MONGO_URI or MONGODB_URI in .env
 *
 * Image fields are filenames only; run npm run download:assets to copy/download binaries
 * into client/public/static/projects/ (see downloadProjectAssets.js).
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { seedProjects, toMongoPayload } = require('./seedProjectsData');

async function main() {
  await connectDB();

  let created = 0;
  let updated = 0;

  for (const raw of seedProjects) {
    const payload = toMongoPayload(raw);
    const existing = await Project.findOne({ slug: payload.slug }).select('_id').lean();

    if (existing) {
      await Project.updateOne({ _id: existing._id }, { $set: payload });
      updated += 1;
    } else {
      await Project.create(payload);
      created += 1;
    }
  }

  console.log(`Projects seed complete: ${created} created, ${updated} updated (${seedProjects.length} total).`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
