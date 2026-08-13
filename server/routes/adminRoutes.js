const express = require('express');
const multer = require('multer');
const { uploadMimeFileFilter, buildStoredFilename } = require('../config/uploadMime');
const { isR2Configured, putObjectBuffer } = require('../config/r2');
const { getPublicApiBaseUrl } = require('../lib/publicApiBaseUrl');
const {
  requireValidMediaUpload,
  requireValidBrochureUpload,
  requireValidImportUpload,
  requireValidImageUpload,
} = require('../middleware/uploadContentValidation');
const { validateMulterFile, IMAGE_ONLY_KINDS } = require('../utils/fileContentValidation');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');
const { adminLimiter, uploadLimiter, expensiveOpLimiter } = require('../middleware/rateLimiters');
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
  publishProjectLayout,
  rollbackProjectLayout,
  listProjectLayoutRevisions,
  cloneProject,
  bulkPublishProjects,
  bulkArchiveProjects,
  bulkDeleteProjects,
  bulkExportProjects,
  bulkImportProjects,
} = require('../controllers/projectController');
const { getSheetsOverview, getSheetPreview } = require('../controllers/sheetsController');
const {
  listCmsPages,
  getCmsPage,
  createCmsPage,
  updateCmsPage,
  publishCmsPage,
  archiveCmsPage,
  deleteCmsPage,
  listCmsPageRevisions,
} = require('../controllers/cmsPageController');
const {
  previewProjectImport,
  applyProjectImport,
  previewBlogImport,
  applyBlogImport,
} = require('../controllers/cmsImportController');
const {
  getUsers,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const {
  uploadFile,
  uploadMediaFiles,
  getUploads,
  getUploadById,
  updateUpload,
  deleteUpload,
  getMediaFolders,
  registerMediaRecord,
} = require('../controllers/uploadController');
const {
  getActivities,
  getUserActivities,
  getRealtimeSummary,
} = require('../controllers/activityController');
const { generateSeo } = require('../controllers/seoController');
const { extractFromBrochure } = require('../controllers/brochureController');
const { importProjectWriteup } = require('../controllers/googleDocController');
const { getAdminCallTracks } = require('../controllers/callTrackController');
const {
  getAdminActiveSessions,
  getAdminPageVisits,
  getAdminUniqueVisitorIps,
} = require('../controllers/visitorController');
const {
  getSettings,
  updateSettings,
  getHomepageAdmin,
  getHomepageDraftPreview,
  saveHomepageDraft,
  publishHomepage,
  MAX_HOME_HERO_BANNERS,
} = require('../controllers/settingsController');
const { createDeveloper, listDevelopers, deleteDeveloper, listDeveloperNameGroups, renameDeveloperName } = require('../controllers/developerController');
const {
  getAdminSeoListings,
  getAdminSeoListingBySlug,
  createSeoListing,
  updateSeoListing,
  deleteSeoListing,
  seedDefaultSeoListings,
} = require('../controllers/seoListingController');
const {
  getAdminBlogPosts,
  createBlogPost,
  updateBlogPost,
  deleteBlogPost,
  seedDefaultBlogPosts,
} = require('../controllers/blogController');
const {
  listAdminPages,
  getAdminPage,
  savePageDraft,
  publishPage,
  archivePage,
  getDraftPreview,
} = require('../controllers/staticPageController');
const {
  getAdminHeroSlides,
  createHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
  reorderHeroSlides,
  seedStarterHeroSlides,
} = require('../controllers/homeHeroSlideController');
const HomeHeroSlide = require('../models/HomeHeroSlide');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
  },
  fileFilter: uploadMimeFileFilter,
});

/** Media Library multi-upload — allows larger assets (video up to 40 MB). */
const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 40 * 1024 * 1024,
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

// In-memory multer for the CMS content-import pipeline (HTML/DOCX/TXT write-ups).
const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/html',
      'text/plain',
    ];
    if (allowed.includes(file.mimetype) || /\.(docx|html?|txt)$/i.test(file.originalname || '')) {
      cb(null, true);
    } else {
      cb(new Error('Only DOCX, HTML, or TXT files are accepted'));
    }
  },
});

router.use(adminLimiter, verifyToken, isAdmin);

router.post('/project', createProject);
router.get('/projects', getAdminProjects);
router.post('/projects/bulk-publish', bulkPublishProjects);
router.post('/projects/bulk-archive', bulkArchiveProjects);
router.post('/projects/bulk-delete', bulkDeleteProjects);
router.post('/projects/bulk-export', bulkExportProjects);
router.post('/projects/bulk-import', bulkImportProjects);
router.get('/project/:id', getAdminProjectById);
router.put('/project/:id', updateProject);
router.patch('/project/:id', updateProject);
router.post('/project/:id/publish', publishProject);
router.post('/project/:id/reject', rejectProject);
router.post('/project/:id/draft', draftProject);
router.post('/project/:id/unpublish', unpublishProject);
router.post('/project/:id/clone', cloneProject);
router.post('/project/:id/layout/publish', publishProjectLayout);
router.post('/project/:id/layout/rollback', rollbackProjectLayout);
router.get('/project/:id/layout/revisions', listProjectLayoutRevisions);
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
router.get('/visitor-sessions', getAdminActiveSessions);
router.get('/page-visits', getAdminPageVisits);
router.get('/visitor-ips', getAdminUniqueVisitorIps);
router.get('/developers', listDevelopers);
router.post('/developers', createDeveloper);
router.delete('/developers/:id', deleteDeveloper);
router.get('/developer-names', listDeveloperNameGroups);
router.post('/developer-names/rename', renameDeveloperName);

router.post('/upload', uploadLimiter, upload.single('file'), requireValidMediaUpload, uploadFile);
router.post('/media/upload', uploadLimiter, mediaUpload.array('files', 20), requireValidMediaUpload, uploadMediaFiles);
router.get('/uploads', getUploads);
router.get('/media/folders', getMediaFolders);
router.get('/upload/:id', getUploadById);
router.patch('/upload/:id', updateUpload);
router.put('/upload/:id', updateUpload);
router.delete('/upload/:id', deleteUpload);
router.post('/seo/generate', expensiveOpLimiter, generateSeo);
router.post(
  '/brochure/extract',
  expensiveOpLimiter,
  brochureUpload.single('brochure'),
  requireValidBrochureUpload,
  extractFromBrochure
);
router.post(
  '/google-doc/import',
  expensiveOpLimiter,
  importUpload.single('file'),
  requireValidImportUpload,
  importProjectWriteup
);

router.post(
  '/import/project',
  expensiveOpLimiter,
  importUpload.single('file'),
  requireValidImportUpload,
  previewProjectImport
);
router.post(
  '/import/project/apply',
  expensiveOpLimiter,
  importUpload.single('file'),
  requireValidImportUpload,
  applyProjectImport
);
router.post(
  '/import/blog',
  expensiveOpLimiter,
  importUpload.single('file'),
  requireValidImportUpload,
  previewBlogImport
);
router.post(
  '/import/blog/apply',
  expensiveOpLimiter,
  importUpload.single('file'),
  requireValidImportUpload,
  applyBlogImport
);

router.get('/cms-pages', listCmsPages);
router.post('/cms-pages', createCmsPage);
router.get('/cms-pages/:id', getCmsPage);
router.put('/cms-pages/:id', updateCmsPage);
router.patch('/cms-pages/:id', updateCmsPage);
router.post('/cms-pages/:id/publish', publishCmsPage);
router.post('/cms-pages/:id/archive', archiveCmsPage);
router.get('/cms-pages/:id/revisions', listCmsPageRevisions);
router.delete('/cms-pages/:id', deleteCmsPage);

router.get('/blogs', getAdminBlogPosts);
router.post('/blogs/seed-defaults', seedDefaultBlogPosts);
router.post('/blogs', createBlogPost);
router.put('/blogs/:slug', updateBlogPost);
router.delete('/blogs/:slug', deleteBlogPost);

router.get('/pages', listAdminPages);
router.get('/pages/:key', getAdminPage);
router.get('/pages/:key/draft-preview', getDraftPreview);
router.put('/pages/:key/draft', savePageDraft);
router.post('/pages/:key/publish', publishPage);
router.post('/pages/:key/archive', archivePage);

router.get('/seo-listings', getAdminSeoListings);
router.post('/seo-listings/seed-defaults', seedDefaultSeoListings);
router.post('/seo-listings', createSeoListing);
router.get('/seo-listings/:slug', getAdminSeoListingBySlug);
router.put('/seo-listings/:slug', updateSeoListing);
router.delete('/seo-listings/:slug', deleteSeoListing);

router.get('/settings', getSettings);
router.put('/settings', updateSettings);

router.get('/homepage', getHomepageAdmin);
router.get('/homepage/draft-preview', getHomepageDraftPreview);
router.put('/homepage/draft', saveHomepageDraft);
router.post('/homepage/publish', publishHomepage);

router.get('/hero-slides', getAdminHeroSlides);
router.post('/hero-slides/seed-starters', seedStarterHeroSlides);
router.post('/hero-slides', createHeroSlide);
router.put('/hero-slides/reorder', reorderHeroSlides);
router.put('/hero-slides/:id', updateHeroSlide);
router.delete('/hero-slides/:id', deleteHeroSlide);

router.post('/hero-slides/:id/desktop-image', uploadLimiter, upload.single('image'), requireValidImageUpload, async (req, res, next) => {
  try {
    if (!req.file) return next({ statusCode: 400, message: 'No file uploaded', errors: [] });
    if (!isR2Configured()) return next({ statusCode: 503, message: 'Object storage is not configured', errors: [] });
    validateMulterFile(req.file, { allowedKinds: IMAGE_ONLY_KINDS });

    const slide = await HomeHeroSlide.findById(req.params.id);
    if (!slide) return next({ statusCode: 404, message: 'Hero slide not found', errors: [] });

    const key = buildStoredFilename(req.file);
    await putObjectBuffer(key, req.file.buffer, req.file.mimetype, {
      originalname: req.file.originalname,
      allowedKinds: IMAGE_ONLY_KINDS,
    });
    const imageUrl = `${getPublicApiBaseUrl(req)}/uploads/${key}`;

    slide.desktopImageUrl = imageUrl;
    slide.mobileImageUrl = imageUrl;
    await slide.save();

    void registerMediaRecord({
      fileName: key,
      fileUrl: imageUrl,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      buffer: req.file.buffer,
      title: slide.heading || 'Hero slide',
      folder: 'hero',
      mediaType: 'image',
    }).catch(() => {});

    return res.status(200).json({ message: 'Hero banner uploaded', data: slide });
  } catch (error) {
    return next(error);
  }
});

router.post('/hero-slides/:id/mobile-image', uploadLimiter, upload.single('image'), requireValidImageUpload, async (req, res, next) => {
  try {
    if (!req.file) return next({ statusCode: 400, message: 'No file uploaded', errors: [] });
    if (!isR2Configured()) return next({ statusCode: 503, message: 'Object storage is not configured', errors: [] });
    validateMulterFile(req.file, { allowedKinds: IMAGE_ONLY_KINDS });

    const slide = await HomeHeroSlide.findById(req.params.id);
    if (!slide) return next({ statusCode: 404, message: 'Hero slide not found', errors: [] });

    const key = buildStoredFilename(req.file);
    await putObjectBuffer(key, req.file.buffer, req.file.mimetype, {
      originalname: req.file.originalname,
      allowedKinds: IMAGE_ONLY_KINDS,
    });
    const imageUrl = `${getPublicApiBaseUrl(req)}/uploads/${key}`;

    // Same image for desktop and mobile
    slide.desktopImageUrl = imageUrl;
    slide.mobileImageUrl = imageUrl;
    await slide.save();

    void registerMediaRecord({
      fileName: key,
      fileUrl: imageUrl,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      buffer: req.file.buffer,
      title: slide.heading || 'Hero slide',
      folder: 'hero',
      mediaType: 'image',
    }).catch(() => {});

    return res.status(200).json({ message: 'Hero banner uploaded', data: slide });
  } catch (error) {
    return next(error);
  }
});

router.post('/settings/hero-banner', uploadLimiter, upload.single('banner'), requireValidImageUpload, async (req, res, next) => {
  try {
    if (!req.file) {
      return next({ statusCode: 400, message: 'No file uploaded', errors: [] });
    }
    if (!isR2Configured()) {
      return next({ statusCode: 503, message: 'Object storage is not configured', errors: [] });
    }
    validateMulterFile(req.file, { allowedKinds: IMAGE_ONLY_KINDS });

    const SiteSettings = require('../models/SiteSettings');
    let settings = await SiteSettings.findById('singleton');
    if (!settings) {
      settings = await SiteSettings.create({ _id: 'singleton' });
    }

    const currentCount = Array.isArray(settings.homeHeroBanners) ? settings.homeHeroBanners.length : 0;
    if (currentCount >= MAX_HOME_HERO_BANNERS) {
      return next({
        statusCode: 400,
        message: `Maximum ${MAX_HOME_HERO_BANNERS} hero banners allowed`,
        errors: [],
      });
    }

    const key = buildStoredFilename(req.file);
    await putObjectBuffer(key, req.file.buffer, req.file.mimetype, {
      originalname: req.file.originalname,
      allowedKinds: IMAGE_ONLY_KINDS,
    });
    const bannerUrl = `${getPublicApiBaseUrl(req)}/uploads/${key}`;
    const alt = typeof req.body?.alt === 'string' ? req.body.alt.trim().slice(0, 200) : '';

    const updated = await SiteSettings.findByIdAndUpdate(
      'singleton',
      {
        $push: { homeHeroBanners: { url: bannerUrl, alt } },
        $set: { updatedAt: new Date() },
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
    );

    void registerMediaRecord({
      fileName: key,
      fileUrl: bannerUrl,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      buffer: req.file.buffer,
      altText: alt,
      title: alt || 'Homepage banner',
      folder: 'hero',
      mediaType: 'image',
    }).catch(() => {});

    return res.status(200).json({ message: 'Hero banner uploaded', data: updated });
  } catch (error) {
    return next(error);
  }
});

router.post('/settings/logo', uploadLimiter, upload.single('logo'), requireValidImageUpload, async (req, res, next) => {
  try {
    if (!req.file) {
      return next({ statusCode: 400, message: 'No file uploaded', errors: [] });
    }
    if (!isR2Configured()) {
      return next({ statusCode: 503, message: 'Object storage is not configured', errors: [] });
    }
    validateMulterFile(req.file, { allowedKinds: IMAGE_ONLY_KINDS });
    const key = buildStoredFilename(req.file);
    await putObjectBuffer(key, req.file.buffer, req.file.mimetype, {
      originalname: req.file.originalname,
      allowedKinds: IMAGE_ONLY_KINDS,
    });
    const logoUrl = `${getPublicApiBaseUrl(req)}/uploads/${key}`;
    const SiteSettings = require('../models/SiteSettings');
    const { serializeSettings } = require('../controllers/settingsController');
    const settings = await SiteSettings.findByIdAndUpdate(
      'singleton',
      { $set: { logoUrl, 'branding.logoUrl': logoUrl, updatedAt: new Date() } },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
    );

    void registerMediaRecord({
      fileName: key,
      fileUrl: logoUrl,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      buffer: req.file.buffer,
      title: 'Site logo',
      folder: 'branding',
      mediaType: 'logo',
    }).catch(() => {});

    return res.status(200).json({ message: 'Logo updated', data: serializeSettings(settings) });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;