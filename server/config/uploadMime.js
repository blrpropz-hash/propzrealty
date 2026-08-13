const path = require('path');
const crypto = require('crypto');
const { allowedMediaMimeTypes } = require('../lib/mediaTypes');

/** Legacy + Media Library MIME map (images, PDF, video, icons). */
const allowedUploadMimeTypes = new Map([
  ...allowedMediaMimeTypes,
]);

const uploadMimeFileFilter = (_req, file, cb) => {
  if (allowedUploadMimeTypes.has(file.mimetype)) {
    cb(null, true);
    return;
  }
  cb(new Error('Only PDF, JPEG, PNG, WEBP, GIF, ICO, MP4, or WEBM files are accepted'));
};

function buildStoredFilename(file) {
  const extension =
    allowedUploadMimeTypes.get(file.mimetype) || path.extname(file.originalname).toLowerCase() || '.bin';
  return `${Date.now()}-${crypto.randomUUID()}${extension}`;
}

/** Keys produced by buildStoredFilename (UUID v4 + allowed extensions). */
const UPLOAD_OBJECT_KEY_REGEX =
  /^\d+-[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|gif|ico|pdf|mp4|webm)$/i;

function isValidUploadObjectKey(key) {
  return typeof key === 'string' && key.length < 512 && UPLOAD_OBJECT_KEY_REGEX.test(key);
}

module.exports = {
  allowedUploadMimeTypes,
  uploadMimeFileFilter,
  buildStoredFilename,
  isValidUploadObjectKey,
};
