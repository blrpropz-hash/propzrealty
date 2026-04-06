/**
 * One-off: dump projects from MongoDB into seedProjectsData.json for seedProjectsData.js.
 * Clears image fields in the exported seed (admin uploads images later).
 *
 * Usage (from server/): node scripts/exportSeedFromMongo.js
 */
require('../config/loadEnv');

const fs = require('fs');
const path = require('path');
const connectDB = require('../config/db');
const Project = require('../models/Project');

function docToSeedRaw(doc) {
  const dev = doc.developer || doc.builder || '';
  const unitConfigs = Array.isArray(doc.unitConfigs)
    ? doc.unitConfigs.map((u) => ({
        type: u.type || '',
        size: u.size || '',
        price: u.price || '',
      }))
    : [];
  return {
    slug: doc.slug || '',
    name: doc.name || doc.title || '',
    developer: dev,
    location: doc.location || '',
    area: doc.area || '',
    type: doc.type || 'apartment',
    status: doc.status || '',
    priceRange: doc.priceRange || doc.price || '',
    pricePerSqft: doc.pricePerSqft || '',
    sizes: doc.sizes || '',
    units: doc.units || '',
    image: '',
    gallery: [],
    amenities: Array.isArray(doc.amenities) ? doc.amenities : [],
    description: doc.description || '',
    possession: doc.possession || '',
    rera: doc.rera || '',
    unitConfigs,
    phone: doc.phone || '',
    whatsapp: doc.whatsapp || '',
  };
}

async function main() {
  await connectDB();
  const docs = await Project.find({}).sort({ slug: 1 }).lean();
  const seed = docs.map(docToSeedRaw);
  const out = path.join(__dirname, 'seedProjectsData.json');
  fs.writeFileSync(out, `${JSON.stringify(seed, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${seed.length} projects to ${out}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
