/**
 * Media Library type helpers — maps MIME / hints to catalog categories.
 */

const MEDIA_TYPES = ['image', 'video', 'document', 'brochure', 'logo', 'icon'];

const allowedMediaMimeTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
  ['image/x-icon', '.ico'],
  ['image/vnd.microsoft.icon', '.ico'],
  ['application/pdf', '.pdf'],
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
]);

function inferMediaType(mimeType = '', hint = '') {
  const hintNorm = String(hint || '')
    .trim()
    .toLowerCase();
  if (MEDIA_TYPES.includes(hintNorm)) return hintNorm;

  const mime = String(mimeType || '').toLowerCase();
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf') return 'document';
  if (mime.includes('icon')) return 'icon';
  if (mime.startsWith('image/')) return 'image';
  return 'document';
}

function parseTags(raw) {
  if (Array.isArray(raw)) {
    return raw
      .map((t) => String(t || '').trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 20);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(/[,;]+/)
      .map((t) => t.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 20);
  }
  return [];
}

module.exports = {
  MEDIA_TYPES,
  allowedMediaMimeTypes,
  inferMediaType,
  parseTags,
};
