const META_TITLE_SUFFIX = '| Propz Realty';
const META_TITLE_SUFFIX_RE = /\|\s*Propz\s+Realty\s*$/i;

/** Ensure meta titles end with `| Propz Realty` (idempotent). */
function formatMetaTitle(title) {
  const trimmed = String(title || '').trim();
  if (!trimmed) return META_TITLE_SUFFIX.replace(/^\|\s*/, '').trim();
  if (META_TITLE_SUFFIX_RE.test(trimmed)) return trimmed;
  return `${trimmed} ${META_TITLE_SUFFIX}`;
}

function needsMetaTitleSuffix(title) {
  const trimmed = String(title || '').trim();
  return Boolean(trimmed) && !META_TITLE_SUFFIX_RE.test(trimmed);
}

module.exports = {
  META_TITLE_SUFFIX,
  formatMetaTitle,
  needsMetaTitleSuffix,
};
