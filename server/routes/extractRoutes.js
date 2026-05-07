const express = require('express');
const multer = require('multer');
const { uploadMimeFileFilter } = require('../config/uploadMime');
const { verifyDeveloperToken } = require('../middleware/authMiddleware');
const { extractFromBrochure } = require('../controllers/brochureController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: uploadMimeFileFilter,
});

router.post('/extract-brochure', verifyDeveloperToken, upload.single('brochure'), extractFromBrochure);

module.exports = router;
