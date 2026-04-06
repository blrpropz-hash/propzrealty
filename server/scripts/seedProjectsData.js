/**
 * Canonical project seed. Image fields are empty; admins add images after login.
 * Regenerate JSON from MongoDB: node scripts/exportSeedFromMongo.js
 */

const seedProjects = require('./seedProjectsData.json');

function mergeImages(doc) {
  const images = [];
  if (doc.image) images.push(doc.image);
  if (Array.isArray(doc.gallery)) images.push(...doc.gallery);
  return [...new Set(images)];
}

function toMongoPayload(raw) {
  return {
    slug: raw.slug,
    name: raw.name,
    title: raw.name,
    developer: raw.developer,
    builder: raw.developer,
    location: raw.location,
    area: raw.area,
    type: raw.type,
    status: raw.status,
    priceRange: raw.priceRange,
    price: raw.priceRange,
    pricePerSqft: raw.pricePerSqft,
    sizes: raw.sizes,
    units: raw.units,
    image: raw.image || '',
    gallery: Array.isArray(raw.gallery) ? raw.gallery : [],
    imageAlt: '',
    galleryAlts: [],
    images: mergeImages(raw),
    amenities: raw.amenities,
    description: raw.description,
    possession: raw.possession,
    rera: raw.rera,
    unitConfigs: raw.unitConfigs,
    phone: raw.phone,
    whatsapp: raw.whatsapp,
    createdBy: 'system',
    approvalStatus: 'approved',
    isPublished: true,
  };
}

module.exports = { seedProjects, toMongoPayload };
