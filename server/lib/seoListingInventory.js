const Project = require('../models/Project');
const SeoListing = require('../models/SeoListing');
const fs = require('fs');
const path = require('path');

const SEO_LISTINGS_PATH = path.join(__dirname, '../../client/src/data/seo-listings.json');

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

const normalize = (value) => String(value || '').trim().toLowerCase();

/** Sarjapur and Sarjapur Road are the same locality for SEO inventory. */
const AREA_EQUIVALENCE_GROUPS = [
  ['sarjapur', 'sarjapur-road', 'sarjapura', 'sarjapur road'],
];

function areaKeysEquivalent(a, b) {
  const sa = slugify(a);
  const sb = slugify(b);
  if (!sa || !sb) return false;
  if (sa === sb) return true;
  return AREA_EQUIVALENCE_GROUPS.some((group) => {
    const set = new Set(group.map(slugify));
    return set.has(sa) && set.has(sb);
  });
}

function getProjectBhkOptions(project) {
  const bhkValues = new Set();
  const addFromText = (value) => {
    const source = String(value || '');
    if (!source.trim()) return;
    const re = /\b(\d+(?:\.\d+)?)\s*bhk\b/gi;
    let m;
    while ((m = re.exec(source)) !== null) {
      bhkValues.add(m[1]);
    }
    const compound =
      /\b(\d+(?:\.\d+)?)((?:\s*(?:,\s+|&\s+|(?:\s+and\s+))\s*\d+(?:\.\d+)?)+)\s*bhk\b/gi;
    while ((m = compound.exec(source)) !== null) {
      bhkValues.add(m[1]);
      const nums = m[2].match(/\d+(?:\.\d+)?/g);
      if (nums) for (const n of nums) bhkValues.add(n);
    }
  };

  for (const unit of project.unitConfigs || []) {
    addFromText(unit?.type);
  }
  addFromText(project.sizes);
  addFromText(project.name);
  addFromText(project.description);
  return [...bhkValues];
}

function getProjectEffectiveArea(project) {
  return String(project.area || project.location || '').trim();
}

function projectMatchesSeoListing(project, listing) {
  const propertyType = normalize(listing.propertyType);
  if (propertyType && propertyType !== 'all') {
    if (normalize(project.type) !== propertyType) return false;
  }

  const bhk = normalize(listing.bhk);
  if (bhk) {
    const options = getProjectBhkOptions(project);
    if (!options.some((option) => normalize(option) === bhk)) return false;
  }

  const areaSlug = slugify(listing.areaSlug);
  if (areaSlug) {
    const projectArea = getProjectEffectiveArea(project);
    if (
      !areaKeysEquivalent(projectArea, listing.areaSlug) &&
      !areaKeysEquivalent(projectArea, listing.areaLabel) &&
      slugify(projectArea) !== areaSlug
    ) {
      return false;
    }
  }

  return true;
}

async function loadPublishedProjectsForInventory() {
  return Project.find({
    isPublished: true,
    approvalStatus: { $ne: 'rejected' },
  })
    .select('name type area location sizes description unitConfigs')
    .lean();
}

function loadSeoListingsFromFile() {
  try {
    const raw = fs.readFileSync(SEO_LISTINGS_PATH, 'utf8');
    const listings = JSON.parse(raw);
    return Array.isArray(listings) ? listings : [];
  } catch {
    return [];
  }
}

async function loadPublishedSeoListings() {
  try {
    const listings = await SeoListing.find({ isPublished: true })
      .sort({ sortOrder: 1, slug: 1 })
      .lean();
    if (listings.length) return listings;
  } catch {
    /* fall through */
  }
  return loadSeoListingsFromFile();
}

/**
 * Returns published SEO listings that have at least one matching published project.
 */
async function getNonEmptySeoListings() {
  const [projects, listings] = await Promise.all([
    loadPublishedProjectsForInventory(),
    loadPublishedSeoListings(),
  ]);

  return listings.filter((listing) =>
    projects.some((project) => projectMatchesSeoListing(project, listing)),
  );
}

function listingHasMatchingProjects(listing, projects) {
  return projects.some((project) => projectMatchesSeoListing(project, listing));
}

module.exports = {
  slugify,
  projectMatchesSeoListing,
  listingHasMatchingProjects,
  loadPublishedProjectsForInventory,
  loadPublishedSeoListings,
  getNonEmptySeoListings,
};
