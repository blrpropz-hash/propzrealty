/**
 * Project CMS helpers — completeness score + structured field normalizers.
 */

const normalizeLabelValueList = (value, max = 40) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      label: String(item?.label || '').trim().slice(0, 120),
      value: String(item?.value || '').trim().slice(0, 500),
    }))
    .filter((item) => item.label || item.value)
    .slice(0, max);
};

const normalizeNearbyPlaces = (value, max = 60) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      category: String(item?.category || '').trim().slice(0, 80),
      name: String(item?.name || '').trim().slice(0, 160),
      distance: String(item?.distance || '').trim().slice(0, 40),
    }))
    .filter((item) => item.name)
    .slice(0, max);
};

const parseOptionalCoordinate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n;
};

const toBool = (value, fallback = false) => {
  if (typeof value === 'boolean') return value;
  if (value === undefined) return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
};

/**
 * Weighted completeness for admin quality meter (0–100).
 */
const computeProjectCompleteness = (project = {}) => {
  const checks = [
    { key: 'name', weight: 8, ok: Boolean(String(project.name || '').trim()) },
    { key: 'location', weight: 6, ok: Boolean(String(project.location || '').trim()) },
    { key: 'area', weight: 4, ok: Boolean(String(project.area || '').trim()) },
    { key: 'developer', weight: 6, ok: Boolean(String(project.developer || project.builder || '').trim()) },
    { key: 'price', weight: 8, ok: Boolean(String(project.priceRange || project.price || '').trim()) },
    { key: 'cover', weight: 10, ok: Boolean(String(project.image || '').trim()) },
    {
      key: 'gallery',
      weight: 8,
      ok: Array.isArray(project.gallery) && project.gallery.filter(Boolean).length >= 2,
    },
    {
      key: 'units',
      weight: 10,
      ok: Array.isArray(project.unitConfigs) && project.unitConfigs.some((u) => String(u?.type || '').trim()),
    },
    {
      key: 'amenities',
      weight: 6,
      ok: Array.isArray(project.amenities) && project.amenities.filter(Boolean).length >= 3,
    },
    {
      key: 'description',
      weight: 6,
      ok: Boolean(String(project.description || '').trim()) || Boolean(project.detailSections?.about?.body),
    },
    {
      key: 'map',
      weight: 8,
      ok:
        Boolean(String(project.locationLink || '').trim()) ||
        (Number.isFinite(Number(project.latitude)) && Number.isFinite(Number(project.longitude))),
    },
    {
      key: 'seo',
      weight: 8,
      ok: Boolean(String(project.seoTitle || '').trim()) && Boolean(String(project.seoDescription || '').trim()),
    },
    {
      key: 'faqs',
      weight: 6,
      ok: Array.isArray(project.faqs) && project.faqs.some((f) => String(f?.question || '').trim()),
    },
    {
      key: 'brochure',
      weight: 4,
      ok: Boolean(String(project.brochureUrl || '').trim()),
    },
    {
      key: 'nearby',
      weight: 2,
      ok: Array.isArray(project.nearbyPlaces) && project.nearbyPlaces.some((p) => String(p?.name || '').trim()),
    },
  ];

  const earned = checks.reduce((sum, c) => sum + (c.ok ? c.weight : 0), 0);
  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const score = total ? Math.round((earned / total) * 100) : 0;

  return {
    score,
    checks: checks.map(({ key, weight, ok }) => ({ key, weight, ok })),
  };
};

module.exports = {
  normalizeLabelValueList,
  normalizeNearbyPlaces,
  parseOptionalCoordinate,
  toBool,
  computeProjectCompleteness,
};
