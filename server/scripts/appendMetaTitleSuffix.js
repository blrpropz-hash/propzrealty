/**
 * Append `| Propz Realty` to stored meta titles in MongoDB (projects, blogs, SEO listings).
 *
 * Usage (from server/): node scripts/appendMetaTitleSuffix.js
 * Dry run:              node scripts/appendMetaTitleSuffix.js --dry-run
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const BlogPost = require('../models/BlogPost');
const SeoListing = require('../models/SeoListing');
const { formatMetaTitle, needsMetaTitleSuffix } = require('../lib/formatMetaTitle');

const dryRun = process.argv.includes('--dry-run');

async function updateField(Model, field, label) {
  const docs = await Model.find({ [field]: { $exists: true, $ne: '' } })
    .select(`_id slug name ${field}`)
    .lean();
  let updated = 0;

  for (const doc of docs) {
    const current = String(doc[field] || '').trim();
    if (!needsMetaTitleSuffix(current)) continue;

    const next = formatMetaTitle(current);
    if (!dryRun) {
      await Model.updateOne({ _id: doc._id }, { $set: { [field]: next } });
    }
    updated += 1;
    const id = doc.slug || doc.name || String(doc._id);
    console.log(`  ${id}: "${current.slice(0, 72)}${current.length > 72 ? '…' : ''}"`);
  }

  console.log(`${label}: ${updated} updated${dryRun ? ' (dry run)' : ''}\n`);
  return updated;
}

async function main() {
  await connectDB();

  if (dryRun) console.log('Dry run — no writes.\n');

  const projectCount = await updateField(Project, 'seoTitle', 'Projects');
  const blogCount = await updateField(BlogPost, 'seoTitle', 'Blog posts');
  const seoCount = await updateField(SeoListing, 'title', 'SEO listings');

  console.log(`Total: ${projectCount + blogCount + seoCount} document(s)${dryRun ? ' would be' : ''} updated.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
