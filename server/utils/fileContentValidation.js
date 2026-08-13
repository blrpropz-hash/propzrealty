/**
 * Task 7 — magic-byte / content validation for uploads.
 * Declared MIME + extension are not trusted alone.
 */

const path = require('path');

const KIND = {
  JPEG: 'jpeg',
  PNG: 'png',
  WEBP: 'webp',
  GIF: 'gif',
  ICO: 'ico',
  PDF: 'pdf',
  MP4: 'mp4',
  WEBM: 'webm',
  DOCX: 'docx',
  HTML: 'html',
  TEXT: 'text',
  SVG: 'svg',
  EXECUTABLE: 'executable',
  UNKNOWN: 'unknown',
  EMPTY: 'empty',
};

const MIME_TO_KIND = new Map([
  ['image/jpeg', KIND.JPEG],
  ['image/jpg', KIND.JPEG],
  ['image/png', KIND.PNG],
  ['image/webp', KIND.WEBP],
  ['image/gif', KIND.GIF],
  ['image/x-icon', KIND.ICO],
  ['image/vnd.microsoft.icon', KIND.ICO],
  ['application/pdf', KIND.PDF],
  ['video/mp4', KIND.MP4],
  ['video/webm', KIND.WEBM],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', KIND.DOCX],
  ['text/html', KIND.HTML],
  ['text/plain', KIND.TEXT],
]);

const KIND_TO_EXTENSIONS = {
  [KIND.JPEG]: ['.jpg', '.jpeg'],
  [KIND.PNG]: ['.png'],
  [KIND.WEBP]: ['.webp'],
  [KIND.GIF]: ['.gif'],
  [KIND.ICO]: ['.ico'],
  [KIND.PDF]: ['.pdf'],
  [KIND.MP4]: ['.mp4'],
  [KIND.WEBM]: ['.webm'],
  [KIND.DOCX]: ['.docx'],
  [KIND.HTML]: ['.html', '.htm'],
  [KIND.TEXT]: ['.txt'],
};

const MEDIA_KINDS = new Set([
  KIND.JPEG,
  KIND.PNG,
  KIND.WEBP,
  KIND.GIF,
  KIND.ICO,
  KIND.PDF,
  KIND.MP4,
  KIND.WEBM,
]);

const BROCHURE_KINDS = new Set([KIND.JPEG, KIND.PNG, KIND.WEBP, KIND.PDF]);
const IMPORT_KINDS = new Set([KIND.DOCX, KIND.HTML, KIND.TEXT]);
const IMAGE_ONLY_KINDS = new Set([KIND.JPEG, KIND.PNG, KIND.WEBP, KIND.GIF, KIND.ICO]);

const bufferStartsWith = (buf, bytes) => {
  if (!Buffer.isBuffer(buf) || buf.length < bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buf[i] !== bytes[i]) return false;
  }
  return true;
};

const looksLikeExecutable = (buf) => {
  if (!Buffer.isBuffer(buf) || buf.length < 2) return false;
  // Windows PE
  if (buf[0] === 0x4d && buf[1] === 0x5a) return true;
  // ELF
  if (bufferStartsWith(buf, [0x7f, 0x45, 0x4c, 0x46])) return true;
  // Mach-O (32/64, fat)
  if (bufferStartsWith(buf, [0xfe, 0xed, 0xfa, 0xce])) return true;
  if (bufferStartsWith(buf, [0xfe, 0xed, 0xfa, 0xcf])) return true;
  if (bufferStartsWith(buf, [0xce, 0xfa, 0xed, 0xfe])) return true;
  if (bufferStartsWith(buf, [0xcf, 0xfa, 0xed, 0xfe])) return true;
  if (bufferStartsWith(buf, [0xca, 0xfe, 0xba, 0xbe])) return true;
  // Shebang scripts
  if (buf[0] === 0x23 && buf[1] === 0x21) return true;
  const head = buf.slice(0, Math.min(buf.length, 256)).toString('utf8').toLowerCase();
  if (head.includes('<?php')) return true;
  if (/<%[\s=]/.test(head)) return true;
  return false;
};

const detectContentKind = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return KIND.EMPTY;

  if (looksLikeExecutable(buffer)) return KIND.EXECUTABLE;

  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return KIND.JPEG;

  // PNG
  if (
    bufferStartsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  ) {
    return KIND.PNG;
  }

  // GIF
  const gif6 = buffer.slice(0, 6).toString('ascii');
  if (gif6 === 'GIF87a' || gif6 === 'GIF89a') return KIND.GIF;

  // WEBP
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return KIND.WEBP;
  }

  // ICO
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x00 &&
    buffer[1] === 0x00 &&
    buffer[2] === 0x01 &&
    buffer[3] === 0x00
  ) {
    return KIND.ICO;
  }

  // PDF (%PDF)
  if (buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-') return KIND.PDF;
  // Some PDFs have a small BOM/whitespace prefix
  if (buffer.length >= 16) {
    const prefix = buffer.slice(0, 1024).toString('latin1');
    if (/%PDF-\d/.test(prefix)) return KIND.PDF;
  }

  // MP4 / ISO BMFF — "ftyp" at offset 4
  if (buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp') return KIND.MP4;

  // WebM / Matroska EBML
  if (bufferStartsWith(buffer, [0x1a, 0x45, 0xdf, 0xa3])) return KIND.WEBM;

  // DOCX / OOXML is a ZIP
  if (
    bufferStartsWith(buffer, [0x50, 0x4b, 0x03, 0x04]) ||
    bufferStartsWith(buffer, [0x50, 0x4b, 0x05, 0x06]) ||
    bufferStartsWith(buffer, [0x50, 0x4b, 0x07, 0x08])
  ) {
    const sniff = buffer.slice(0, Math.min(buffer.length, 8192)).toString('latin1');
    if (/\[Content_Types\]\.xml/i.test(sniff) || /word\//i.test(sniff)) {
      return KIND.DOCX;
    }
    // Generic ZIP without OOXML markers — not accepted as media/import
    return KIND.UNKNOWN;
  }

  const textHead = buffer.slice(0, Math.min(buffer.length, 512)).toString('utf8').trimStart();
  const lower = textHead.toLowerCase();

  // SVG (reject for image uploads; detect explicitly)
  if (
    (lower.startsWith('<?xml') && lower.includes('<svg')) ||
    lower.startsWith('<svg')
  ) {
    return KIND.SVG;
  }

  if (
    lower.startsWith('<!doctype html') ||
    lower.startsWith('<html') ||
    (lower.startsWith('<?xml') && lower.includes('<html'))
  ) {
    return KIND.HTML;
  }

  // Heuristic text: mostly printable, not a known binary header
  let printable = 0;
  const sampleLen = Math.min(buffer.length, 2048);
  for (let i = 0; i < sampleLen; i += 1) {
    const c = buffer[i];
    if (c === 0x09 || c === 0x0a || c === 0x0d || (c >= 0x20 && c <= 0x7e) || c >= 0x80) {
      printable += 1;
    }
  }
  if (sampleLen > 0 && printable / sampleLen >= 0.85) {
    if (lower.includes('<html') || lower.includes('<!doctype')) return KIND.HTML;
    return KIND.TEXT;
  }

  return KIND.UNKNOWN;
};

const hasPathTraversal = (name) => {
  const raw = String(name || '');
  if (!raw) return false;
  if (raw.includes('\0')) return true;
  const normalized = raw.replace(/\\/g, '/');
  if (normalized.includes('../') || normalized.includes('..\\')) return true;
  if (normalized.startsWith('/') || /^[a-zA-Z]:\//.test(normalized)) return true;
  if (/(^|\/)\.\.(\/|$)/.test(normalized)) return true;
  return false;
};

const extensionForName = (originalname) => {
  const base = path.basename(String(originalname || ''));
  const ext = path.extname(base).toLowerCase();
  return ext;
};

const EXT_TO_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.html': 'text/html',
  '.htm': 'text/html',
  '.txt': 'text/plain',
};

/** When browsers send octet-stream, recover a candidate MIME from a safe extension. */
const coerceMimeType = (mimetype, originalname) => {
  const mime = String(mimetype || '').trim().toLowerCase();
  if (mime && mime !== 'application/octet-stream' && MIME_TO_KIND.has(mime)) {
    return mime;
  }
  const ext = extensionForName(originalname);
  return EXT_TO_MIME[ext] || mime;
};

const clientError = (message) => {
  const err = new Error(message);
  err.statusCode = 400;
  err.errors = [];
  return err;
};

/**
 * Validate buffer + declared MIME (+ optional filename) for an upload policy.
 *
 * @param {object} opts
 * @param {Buffer} opts.buffer
 * @param {string} opts.mimetype
 * @param {string} [opts.originalname]
 * @param {Set<string>|string[]} [opts.allowedKinds] — defaults to media library kinds
 * @param {boolean} [opts.requireExtensionMatch=true]
 * @param {boolean} [opts.coerceMimeFromExtension=false]
 */
const validateUploadContent = ({
  buffer,
  mimetype,
  originalname = '',
  allowedKinds = MEDIA_KINDS,
  requireExtensionMatch = true,
  coerceMimeFromExtension = false,
} = {}) => {
  if (hasPathTraversal(originalname)) {
    throw clientError('Invalid filename');
  }

  let mime = String(mimetype || '').trim().toLowerCase();
  if (coerceMimeFromExtension) {
    mime = coerceMimeType(mime, originalname);
  }

  const expectedKind = MIME_TO_KIND.get(mime);
  if (!expectedKind) {
    throw clientError('Unsupported file type');
  }

  const allowed = allowedKinds instanceof Set ? allowedKinds : new Set(allowedKinds);
  if (!allowed.has(expectedKind)) {
    throw clientError('Unsupported file type for this upload');
  }

  const detected = detectContentKind(buffer);
  if (detected === KIND.EMPTY) {
    throw clientError('Empty file is not allowed');
  }
  if (detected === KIND.EXECUTABLE) {
    throw clientError('Executable content is not allowed');
  }
  if (detected === KIND.SVG) {
    throw clientError('SVG uploads are not allowed');
  }

  if (detected !== expectedKind) {
    throw clientError('File content does not match declared type');
  }

  if (requireExtensionMatch && originalname) {
    const ext = extensionForName(originalname);
    // Allow missing extension (some clients omit it); when present, must match kind.
    if (ext) {
      const allowedExts = KIND_TO_EXTENSIONS[expectedKind] || [];
      if (!allowedExts.includes(ext)) {
        throw clientError('File extension does not match file type');
      }
      // Reject names like evil.php.jpg (dangerous intermediate extension).
      const base = path.basename(String(originalname));
      const withoutFinalExt = base.slice(0, base.length - ext.length).toLowerCase();
      if (/\.(php|phtml|asp|aspx|jsp|cgi|exe|sh|bat|cmd|js|mjs|cjs)(\.|$)/i.test(`${withoutFinalExt}.`)) {
        throw clientError('Invalid filename');
      }
    }
  }

  return { kind: detected, mime };
};

const validateMulterFile = (file, options = {}) => {
  if (!file) throw clientError('File is required');
  const result = validateUploadContent({
    buffer: file.buffer,
    mimetype: file.mimetype,
    originalname: file.originalname,
    ...options,
  });
  // Keep downstream Content-Type consistent with validated kind.
  if (result.mime && file.mimetype !== result.mime) {
    file.mimetype = result.mime;
  }
  return result;
};

module.exports = {
  KIND,
  MIME_TO_KIND,
  KIND_TO_EXTENSIONS,
  MEDIA_KINDS,
  BROCHURE_KINDS,
  IMPORT_KINDS,
  IMAGE_ONLY_KINDS,
  detectContentKind,
  looksLikeExecutable,
  hasPathTraversal,
  coerceMimeType,
  validateUploadContent,
  validateMulterFile,
};
