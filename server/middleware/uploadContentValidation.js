const {
  validateMulterFile,
  MEDIA_KINDS,
  BROCHURE_KINDS,
  IMPORT_KINDS,
  IMAGE_ONLY_KINDS,
} = require('../utils/fileContentValidation');

/**
 * Express middleware: after multer, verify magic bytes match declared MIME.
 * @param {object} [options] forwarded to validateMulterFile
 */
const requireValidUploadContent = (options = {}) => (req, _res, next) => {
  try {
    const files = [];
    if (req.file) files.push(req.file);
    if (Array.isArray(req.files)) files.push(...req.files);
    if (!files.length) {
      return next();
    }
    for (const file of files) {
      validateMulterFile(file, options);
    }
    return next();
  } catch (err) {
    if (err && err.statusCode) return next(err);
    return next({
      statusCode: 400,
      message: err && err.message ? err.message : 'Invalid file upload',
      errors: [],
    });
  }
};

const requireValidMediaUpload = requireValidUploadContent({ allowedKinds: MEDIA_KINDS });
const requireValidBrochureUpload = requireValidUploadContent({
  allowedKinds: BROCHURE_KINDS,
  coerceMimeFromExtension: true,
});
const requireValidImportUpload = requireValidUploadContent({
  allowedKinds: IMPORT_KINDS,
  coerceMimeFromExtension: true,
});
const requireValidImageUpload = requireValidUploadContent({ allowedKinds: IMAGE_ONLY_KINDS });

module.exports = {
  requireValidUploadContent,
  requireValidMediaUpload,
  requireValidBrochureUpload,
  requireValidImportUpload,
  requireValidImageUpload,
};
