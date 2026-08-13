/**
 * Update Isha Hi-Life map location in MongoDB.
 * Usage (from server/): node scripts/updateIshaHiLifeLocation.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');

const SLUG = 'isha-hilife-2bhk-and-3bhk-apartments-near-hoskote-whitefield-bengaluru';
const LOCATION =
  'Isha Hi-Life, Sy.no:17, Thirumalashettyhalli road, Whitefield, Chikka Tirupathi, Bengaluru, Karnataka 560117';
const LOCATION_LINK = 'https://maps.google.com/maps?q=Isha+Hi-Life+Thirumalasettihalli+Whitefield+Bengaluru';
const LATITUDE = 12.9830107;
const LONGITUDE = 77.7836575;

async function main() {
  await connectDB();

  const updated = await Project.findOneAndUpdate(
    { slug: SLUG },
    {
      $set: {
        location: LOCATION,
        locationLink: LOCATION_LINK,
        latitude: LATITUDE,
        longitude: LONGITUDE,
        area: 'Whitefield',
      },
    },
    { returnDocument: 'after' },
  );

  if (!updated) {
    console.error(`Project not found: ${SLUG}`);
    process.exit(1);
  }

  console.log('Updated Isha Hi-Life location:');
  console.log('  location:', updated.location);
  console.log('  lat/lng:', updated.latitude, updated.longitude);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
