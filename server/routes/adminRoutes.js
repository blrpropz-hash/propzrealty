const express = require('express');
const crypto = require('crypto');
const multer = require('multer');
const path = require('path');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');
const { adminLimiter } = require('../middleware/rateLimiters');
const {
  createProject,
  getAdminProjectById,
  getAdminProjects,
  updateProject,
  deleteProject,
  publishProject,
} = require('../controllers/projectController');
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
} = require('../controllers/activityController');
const { generateSeo } = require('../controllers/seoController');
const { extractFromBrochure } = require('../controllers/brochureController');
const { getAdminCallTracks } = require('../controllers/callTrackController');

const router = express.Router();

const allowedUploadMimeTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
]);

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (_req, file, cb) => {
    const extension = allowedUploadMimeTypes.get(file.mimetype) || path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 8 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (allowedUploadMimeTypes.has(file.mimetype)) {
      cb(null, true);
      return;
    }

    cb(new Error('Only PDF, JPEG, PNG, or WEBP files are accepted'));
  },
});

// In-memory multer for brochure parsing (no disk write needed)
const brochureUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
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
router.post('/publish/:id', publishProject);
router.delete('/project/:id', deleteProject);

router.get('/users', getUsers);
router.put('/user/:id', updateUser);
router.delete('/user/:id', deleteUser);
router.get('/activities', getActivities);
router.get('/users/:id/activities', getUserActivities);
router.get('/call-tracks', getAdminCallTracks);

router.post('/upload', upload.single('file'), uploadFile);
router.get('/uploads', getUploads);
router.delete('/upload/:id', deleteUpload);
router.post('/seo/generate', generateSeo);
router.post('/brochure/extract', brochureUpload.single('brochure'), extractFromBrochure);

module.exports = router;