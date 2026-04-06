/**
 * Clears image fields for every project in MongoDB (admin re-uploads via panel).
 * Usage (from server/): node scripts/clearAllProjectImages.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');

async function main() {
  await connectDB();
  const result = await Project.updateMany(
    {},
    {
      $set: {
        image: '',
        imageAlt: '',
        gallery: [],
        galleryAlts: [],
        images: [],
      },
    }
  );
  console.log(
    `Matched ${result.matchedCount} projects; updated ${result.modifiedCount} (others already had no images).`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
