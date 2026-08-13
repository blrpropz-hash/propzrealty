/** Build legacy `size` field and normalize unit rows for MongoDB. */

function stripNum(value) {
  return String(value || '')
    .trim()
    .replace(/,/g, '')
    .replace(/\s*sq\.?\s*ft\.?$/i, '');
}

function buildLegacySizeField(superBuiltUp, carpetArea) {
  const s = stripNum(superBuiltUp);
  const c = stripNum(carpetArea);
  if (s && c) return `Super built-up: ${s} sqft | Carpet: ${c} sqft`;
  if (s) return `${s} sqft`;
  if (c) return `Carpet: ${c} sqft`;
  return '';
}

function normalizeUnitRow(unit) {
  const superBuiltUp = stripNum(unit.superBuiltUp);
  const carpetArea = stripNum(unit.carpetArea);
  return {
    type: String(unit.type || '').trim(),
    superBuiltUp,
    carpetArea,
    price: String(unit.price || '').trim(),
    size: buildLegacySizeField(superBuiltUp, carpetArea),
    floorPlanUrl: String(unit.floorPlanUrl || '').trim(),
  };
}

function normalizeUnitConfigs(units) {
  return (Array.isArray(units) ? units : []).map(normalizeUnitRow).filter((u) => u.type && u.price);
}

module.exports = {
  stripNum,
  buildLegacySizeField,
  normalizeUnitRow,
  normalizeUnitConfigs,
};
