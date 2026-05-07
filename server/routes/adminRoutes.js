const express = require('express');
const multer = require('multer');
const { uploadMimeFileFilter, buildStoredFilename } = require('../config/uploadMime');
const { isR2Configured, putObjectBuffer } = require('../config/r2');
const { getPublicApiBaseUrl } = require('../lib/publicApiBaseUrl');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');
const { adminLimiter } = require('../middleware/rateLimiters');
const {
  createProject,
  getAdminProjectById,
  getAdminProjects,
  updateProject,
  deleteProject,
  publishProject,
  rejectProject,
  draftProject,
  unpublishProject,
} = require('../controllers/projectController');
const { getSheetsOverview, getSheetPreview } = require('../controllers/sheetsController');
const {
  getUsers,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const {
  uploadFile,
  getUploads,
  deleteUpload,
} = require('../controllers/uploadController');
const {
  getActivities,
  getUserActivities,
  getRealtimeSummary,
} = require('../controllers/activityController');
const { generateSeo } = require('../controllers/seoController');
const { extractFromBrochure } = require('../controllers/brochureController');
const { getAdminCallTracks } = require('../controllers/callTrackController');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { createDeveloper, listDevelopers, deleteDeveloper } = require('../controllers/developerController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
  },
  fileFilter: uploadMimeFileFilter,
});

// In-memory multer for brochure parsing (no disk write needed)
const brochureUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPEG, PNG, or WEBP files are accepted'));
    }
  },
});

router.use(adminLimiter, verifyToken, isAdmin);

router.post('/project', createProject);
router.get('/projects', getAdminProjects);
router.get('/project/:id', getAdminProjectById);
router.put('/project/:id', updateProject);
router.patch('/project/:id', updateProject);
router.post('/project/:id/publish', publishProject);
router.post('/project/:id/reject', rejectProject);
router.post('/project/:id/draft', draftProject);
router.post('/project/:id/unpublish', unpublishProject);
router.post('/publish/:id', publishProject);
router.delete('/project/:id', deleteProject);

router.get('/sheets', getSheetsOverview);
router.get('/sheets/preview/:kind', getSheetPreview);

router.get('/users', getUsers);
router.put('/user/:id', updateUser);
router.delete('/user/:id', deleteUser);
router.get('/activities', getActivities);
router.get('/users/:id/activities', getUserActivities);
router.get('/realtime/summary', getRealtimeSummary);
router.get('/call-tracks', getAdminCallTracks);
router.get('/developers', listDevelopers);
router.post('/developers', createDeveloper);
router.delete('/developers/:id', deleteDeveloper);

router.post('/upload', upload.single('file'), uploadFile);
router.get('/uploads', getUploads);
router.delete('/upload/:id', deleteUpload);
router.post('/seo/generate', generateSeo);
router.post('/brochure/extract', brochureUpload.single('brochure'), extractFromBrochure);

router.get('/settings', getSettings);
router.put('/settings', updateSettings);
router.post('/settings/logo', upload.single('logo'), async (req, res, next) => {
  try {
    if (!req.file) {
      return next({ statusCode: 400, message: 'No file uploaded', errors: [] });
    }
    if (!isR2Configured()) {
      return next({ statusCode: 503, message: 'Object storage is not configured', errors: [] });
    }
    const key = buildStoredFilename(req.file);
    await putObjectBuffer(key, req.file.buffer, req.file.mimetype);
    const logoUrl = `${getPublicApiBaseUrl(req)}/uploads/${key}`;
    const SiteSettings = require('../models/SiteSettings');
    const settings = await SiteSettings.findByIdAndUpdate(
      'singleton',
      { $set: { logoUrl, updatedAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return res.status(200).json({ message: 'Logo updated', data: settings });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;