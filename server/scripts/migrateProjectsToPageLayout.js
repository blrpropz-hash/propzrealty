/**
 * Idempotent migration: ensure pageLayout + masterPlan exist on all projects.
 *
 * Usage (from server/):
 *   node scripts/migrateProjectsToPageLayout.js --dry-run
 *   node scripts/migrateProjectsToPageLayout.js
 *   node scripts/migrateProjectsToPageLayout.js --seed-blocks
 */
require('../config/loadEnv');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const { normalizePageLayout, normalizeMasterPlan } = require('../lib/cms/pageLayout');
const { synthesizeLegacyBlocks } = require('../lib/cms/resolveProjectPage');

const dryRun = process.argv.includes('--dry-run');
const seedBlocks = process.argv.includes('--seed-blocks');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const projects = await Project.find({}).select('_id name pageLayout masterPlan detailSections description heroTitle publicDisplayName gallery image amenities youtubeUrl instagramReelUrl virtualTour developer builder sizes area location status priceRange price unitConfigs highlightItems faqs').lean();

  let updated = 0;
  for (const p of projects) {
    const pageLayout = normalizePageLayout(p.pageLayout);
    const masterPlan = normalizeMasterPlan(p.masterPlan);
    let changed = false;

    if (!p.pageLayout || p.pageLayout.mode == null) {
      changed = true;
    }
    if (!p.masterPlan || p.masterPlan.enabled == null) {
      changed = true;
    }

    if (seedBlocks && (!pageLayout.blocks || !pageLayout.blocks.length)) {
      pageLayout.blocks = synthesizeLegacyBlocks({ ...p, masterPlan });
      // Keep mode legacy until admin publishes
      pageLayout.mode = 'legacy';
      changed = true;
    }

    if (!changed) continue;
    updated += 1;
    if (dryRun) {
      console.log('[dry-run] would update', p._id, p.name);
      continue;
    }
    await Project.updateOne(
      { _id: p._id },
      {
        $set: {
          pageLayout,
          masterPlan,
        },
      },
    );
  }

  console.log(JSON.stringify({ total: projects.length, updated, dryRun, seedBlocks }, null, 2));
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
