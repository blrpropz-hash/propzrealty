/**
 * Explicit field allowlists for Project create/update.
 * Prevents mass-assignment of approval, ownership, and system fields.
 */

/** Content fields developers may set on create/update (drafts only). */
const DEVELOPER_PROJECT_FIELDS = Object.freeze([
  'name',
  'title',
  'slug',
  'location',
  'locationLink',
  'builder',
  'developer',
  'area',
  'type',
  'status',
  'priceRange',
  'price',
  'pricePerSqft',
  'sizes',
  'units',
  'possession',
  'rera',
  'phone',
  'whatsapp',
  'image',
  'imageAlt',
  'gallery',
  'galleryAlts',
  'seoTitle',
  'seoDescription',
  'seoKeywords',
  'canonicalUrl',
  'ogImage',
  'schemaMarkup',
  'faqs',
  'specifications',
  'connectivity',
  'nearbyPlaces',
  'favicon',
  'unitConfigs',
  'description',
  'publicDisplayName',
  'heroTitle',
  'detailSections',
  'masterPlan',
  'highlightItems',
  'amenities',
  'images',
  'virtualTour',
  'youtubeUrl',
  'instagramReelUrl',
  'brochureUrl',
  'costSheetUrl',
  'latitude',
  'longitude',
  'submittedByName',
  'priceHistory',
]);

/**
 * Fields admins may set via project create/update.
 * Reviewer identity (reviewedByAdmin / reviewedAt) is set only by
 * publish / reject / draft workflow endpoints — never from request body.
 */
const ADMIN_PROJECT_FIELDS = Object.freeze([
  ...DEVELOPER_PROJECT_FIELDS,
  'previousSlugs',
  'pageLayout',
  'isFeatured',
  'isTrending',
  'isLuxury',
  'isReadyToMove',
  'isNewLaunch',
  'developerId',
  'createdBy',
  'approvalStatus',
  'approvalRemarks',
  'isPublished',
  'extractedRaw',
]);

/** Never accepted from client body on any project write. */
const PROJECT_SYSTEM_FIELDS = Object.freeze([
  '_id',
  'id',
  '__v',
  'createdAt',
  'updatedAt',
  'reviewedByAdmin',
  'reviewedAt',
  'submittedByDeveloper',
]);

/**
 * Pick only allowlisted keys that are present on `raw`.
 * @param {object} raw
 * @param {readonly string[]} allowlist
 * @returns {object}
 */
function pickAllowedProjectFields(raw = {}, allowlist = []) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const key of allowlist) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      out[key] = source[key];
    }
  }
  return out;
}

module.exports = {
  DEVELOPER_PROJECT_FIELDS,
  ADMIN_PROJECT_FIELDS,
  PROJECT_SYSTEM_FIELDS,
  pickAllowedProjectFields,
};
