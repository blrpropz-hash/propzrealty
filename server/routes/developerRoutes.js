const express = require('express');
const multer = require('multer');
const { uploadMimeFileFilter } = require('../config/uploadMime');
const { authLimiter } = require('../middleware/rateLimiters');
const { verifyDeveloperToken, verifyToken, isAdmin } = require('../middleware/authMiddleware');
const { uploadFile } = require('../controllers/uploadController');
const {
  loginDeveloper,
  createDeveloper,
  listDevelopers,
  getDeveloperProjects,
  createDeveloperProject,
  updateDeveloperProject,
} = require('../controllers/developerController');
const { extractFromBrochure } = require('../controllers/brochureController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: uploadMimeFileFilter,
});

router.post('/login', authLimiter, loginDeveloper);
router.get('/projects', verifyDeveloperToken, getDeveloperProjects);
router.post('/projects', verifyDeveloperToken, createDeveloperProject);
router.put('/projects/:id', verifyDeveloperToken, updateDeveloperProject);
router.post('/upload', verifyDeveloperToken, upload.single('file'), uploadFile);

router.post('/extract-brochure', verifyDeveloperToken, upload.single('brochure'), extractFromBrochure);

router.get('/list', verifyToken, isAdmin, listDevelopers);
router.post('/create', verifyToken, isAdmin, createDeveloper);

module.exports = router;
