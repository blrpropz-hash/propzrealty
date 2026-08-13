/**
 * Apply researched unitConfigs (superBuiltUp + carpetArea + price) to MongoDB projects.
 *
 * Usage (from server/):
 *   npm run apply:unit-configs
 *   npm run apply:unit-configs -- --dry-run
 *
 * Requires MONGO_URI or MONGODB_URI in server/.env
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { projects, skipped } = require('../data/projectUnitConfigs');
const { normalizeUnitConfigs } = require('./unitConfigHelpers');

const dryRun = process.argv.includes('--dry-run');

async function main() {
  await connectDB();

  const slugs = Object.keys(projects);
  let applied = 0;
  let notFound = 0;

  for (const slug of slugs) {
    const rawUnits = projects[slug];
    const unitConfigs = normalizeUnitConfigs(rawUnits);

    if (!unitConfigs.length) {
      console.warn(`[skip] ${slug} — no unit rows after normalize`);
      continue;
    }

    const existing = await Project.findOne({ slug }).select('_id name slug unitConfigs').lean();
    if (!existing) {
      notFound += 1;
      console.warn(`[not found] ${slug}`);
      continue;
    }

    if (dryRun) {
      console.log(`[dry-run] ${slug} (${existing.name}) → ${unitConfigs.length} units`);
      applied += 1;
      continue;
    }

    await Project.updateOne({ _id: existing._id }, { $set: { unitConfigs } });
    applied += 1;
    console.log(`[applied] ${slug} — ${unitConfigs.length} unit config(s)`);
  }

  console.log('');
  console.log(
    `Done: ${applied} project(s) ${dryRun ? 'would be ' : ''}updated, ${notFound} slug(s) not in DB.`,
  );
  console.log(`Intentionally skipped (${skipped.length}): ${skipped.join(', ')}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
