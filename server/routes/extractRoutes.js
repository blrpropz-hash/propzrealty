const express = require('express');
const multer = require('multer');
const { uploadMimeFileFilter } = require('../config/uploadMime');
const { verifyDeveloperToken } = require('../middleware/authMiddleware');
const { requireValidBrochureUpload } = require('../middleware/uploadContentValidation');
const { expensiveOpLimiter } = require('../middleware/rateLimiters');
const { extractFromBrochure } = require('../controllers/brochureController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: uploadMimeFileFilter,
});

router.post(
  '/extract-brochure',
  verifyDeveloperToken,
  expensiveOpLimiter,
  upload.single('brochure'),
  requireValidBrochureUpload,
  extractFromBrochure
);

module.exports = router;
