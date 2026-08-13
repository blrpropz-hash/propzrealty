const Upload = require('../models/Upload');
const { isR2Configured, putObjectBuffer, deleteObjectKey } = require('../config/r2');
const { buildStoredFilename } = require('../config/uploadMime');
const { getPublicApiBaseUrl } = require('../lib/publicApiBaseUrl');
const { inferMediaType, parseTags, MEDIA_TYPES } = require('../lib/mediaTypes');
const { getImageDimensions } = require('../lib/imageDimensions');
const { findMediaUsage } = require('../lib/mediaUsage');
const { validateMulterFile, MEDIA_KINDS } = require('../utils/fileContentValidation');

/** Always build a public URL from fileName so localhost/stale hosts never leak to the admin UI. */
const resolvePublicFileUrl = (fileName, req) => {
  const key = String(fileName || '').trim().replace(/^\/+/, '');
  if (!key) return '';
  return `${getPublicApiBaseUrl(req)}/uploads/${key}`;
};

const serializeUpload = (doc, req) => {
  const raw = doc?.toObject ? doc.toObject({ versionKey: false }) : { ...(doc || {}) };
  const fileName = raw.fileName || '';
  return {
    _id: raw._id,
    fileName,
    fileUrl: resolvePublicFileUrl(fileName, req) || raw.fileUrl || '',
    type: raw.type || '',
    altText: raw.altText || '',
    title: raw.title || raw.originalName || raw.fileName || '',
    description: raw.description || '',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    folder: raw.folder || 'general',
    mediaType: raw.mediaType || inferMediaType(raw.type),
    originalName: raw.originalName || '',
    fileSize: Number(raw.fileSize) || 0,
    width: raw.width ?? null,
    height: raw.height ?? null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt || raw.createdAt,
  };
};

const buildUploadDocFromFile = (file, body = {}, req) => {
  // Defense in depth — never persist to R2 without content validation.
  validateMulterFile(file, { allowedKinds: MEDIA_KINDS });

  const fileName = buildStoredFilename(file);
  const fileUrl = resolvePublicFileUrl(fileName, req);
  const mediaType = inferMediaType(file.mimetype, body.mediaType);
  const dims =
    String(file.mimetype || '').startsWith('image/')
      ? getImageDimensions(file.buffer, file.mimetype)
      : { width: null, height: null };
  const originalName = String(file.originalname || '').trim().slice(0, 200);
  const title =
    String(body.title || '').trim().slice(0, 160) ||
    originalName.replace(/\.[^.]+$/, '') ||
    fileName;

  return {
    fileName,
    fileUrl,
    buffer: file.buffer,
    mimetype: file.mimetype,
    doc: {
      fileName,
      fileUrl,
      type: file.mimetype,
      altText: String(body.altText || body.alt || '').trim().slice(0, 300),
      title,
      description: String(body.description || '').trim().slice(0, 2000),
      tags: parseTags(body.tags),
      folder: String(body.folder || 'general').trim().slice(0, 80) || 'general',
      mediaType,
      originalName,
      fileSize: Number(file.size) || (file.buffer ? file.buffer.length : 0),
      width: dims.width,
      height: dims.height,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };
};

/** Persist a multer file to R2 + Upload collection (shared by single/multi). */
const persistUploadedFile = async (file, body, req) => {
  const built = buildUploadDocFromFile(file, body, req);
  await putObjectBuffer(built.fileName, built.buffer, built.mimetype);
  const upload = await Upload.create(built.doc);
  return upload;
};

/**
 * POST /api/admin/upload — single file (legacy field name: `file`).
 * Accepts optional metadata: title, altText, description, tags, folder, mediaType.
 * Response shape unchanged: { message, data: upload }.
 */
const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['File is required'],
      });
    }

    if (!isR2Configured()) {
      return next({
        statusCode: 503,
        message: 'Object storage is not configured',
        errors: [],
      });
    }

    const upload = await persistUploadedFile(req.file, req.body || {}, req);

    return res.status(201).json({
      message: 'File uploaded successfully',
      data: serializeUpload(upload, req),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/admin/media/upload — one or many files (`files` field).
 * Returns { message, data: Upload[] }.
 */
const uploadMediaFiles = async (req, res, next) => {
  try {
    const files = Array.isArray(req.files) ? req.files : req.file ? [req.file] : [];
    if (!files.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['At least one file is required'],
      });
    }

    if (!isR2Configured()) {
      return next({
        statusCode: 503,
        message: 'Object storage is not configured',
        errors: [],
      });
    }

    const body = req.body || {};
    const created = [];
    const errors = [];

    for (const file of files) {
      try {
        const upload = await persistUploadedFile(file, body, req);
        created.push(serializeUpload(upload, req));
      } catch (err) {
        const { safeUploadFailureMessage } = require('../utils/safeClientError');
        errors.push({
          name: file.originalname || 'file',
          message: safeUploadFailureMessage(err),
        });
      }
    }

    if (!created.length) {
      return next({
        statusCode: 400,
        message: 'All uploads failed',
        errors: errors.map((e) => e.message),
      });
    }

    return res.status(201).json({
      message: created.length === 1 ? 'File uploaded successfully' : `${created.length} files uploaded`,
      data: created,
      errors: errors.length ? errors : undefined,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/admin/uploads
 * Query: q, mediaType, folder, sort (newest|oldest|name|size), page, limit
 * Always returns { data: Upload[] }. When page/limit provided, also returns meta.
 * Without page: returns up to 500 newest (backward compatible listing).
 */
const getUploads = async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const mediaType = String(req.query.mediaType || '').trim().toLowerCase();
    const folder = String(req.query.folder || '').trim();
    const sortKey = String(req.query.sort || 'newest').trim().toLowerCase();
    const hasPaging = req.query.page !== undefined || req.query.limit !== undefined;
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || (hasPaging ? '24' : '500')), 10) || 24));

    const filter = {};
    if (mediaType && MEDIA_TYPES.includes(mediaType)) {
      filter.mediaType = mediaType;
    }
    if (folder) {
      filter.folder = folder;
    }
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { title: rx },
        { altText: rx },
        { description: rx },
        { originalName: rx },
        { fileName: rx },
        { tags: rx },
        { folder: rx },
      ];
    }

    let sort = { createdAt: -1 };
    if (sortKey === 'oldest') sort = { createdAt: 1 };
    else if (sortKey === 'name') sort = { title: 1 };
    else if (sortKey === 'size') sort = { fileSize: -1 };

    const total = await Upload.countDocuments(filter);
    const skip = hasPaging ? (page - 1) * limit : 0;
    const uploads = await Upload.find(filter).sort(sort).skip(skip).limit(limit).lean();

    const payload = {
      data: uploads.map((u) => serializeUpload(u, req)),
    };

    if (hasPaging || q || mediaType || folder) {
      payload.meta = {
        total,
        page: hasPaging ? page : 1,
        limit,
        pages: Math.max(1, Math.ceil(total / limit)),
        mediaTypes: MEDIA_TYPES,
      };
    }

    return res.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
};

const getUploadById = async (req, res, next) => {
  try {
    const upload = await Upload.findById(req.params.id);
    if (!upload) {
      return next({ statusCode: 404, message: 'Upload not found', errors: [] });
    }
    const usage = await findMediaUsage(upload.fileUrl);
    return res.status(200).json({ data: serializeUpload(upload, req), usage });
  } catch (error) {
    return next(error);
  }
};

const updateUpload = async (req, res, next) => {
  try {
    const upload = await Upload.findById(req.params.id);
    if (!upload) {
      return next({ statusCode: 404, message: 'Upload not found', errors: [] });
    }

    const body = req.body || {};
    if (typeof body.title === 'string') upload.title = body.title.trim().slice(0, 160);
    if (typeof body.altText === 'string') upload.altText = body.altText.trim().slice(0, 300);
    if (typeof body.description === 'string') upload.description = body.description.trim().slice(0, 2000);
    if (body.tags !== undefined) upload.tags = parseTags(body.tags);
    if (typeof body.folder === 'string') {
      upload.folder = body.folder.trim().slice(0, 80) || 'general';
    }
    if (typeof body.mediaType === 'string' && MEDIA_TYPES.includes(body.mediaType.trim().toLowerCase())) {
      upload.mediaType = body.mediaType.trim().toLowerCase();
    }
    upload.updatedAt = new Date();
    await upload.save();

    return res.status(200).json({
      message: 'Media updated',
      data: serializeUpload(upload, req),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/admin/upload/:id
 * Soft validation: if URL appears in use and force!==true, return 409 with usage list.
 * ?force=true deletes anyway (after warning confirmed in UI).
 * ?checkOnly=true returns usage without deleting.
 */
const deleteUpload = async (req, res, next) => {
  try {
    const upload = await Upload.findById(req.params.id);

    if (!upload) {
      return next({
        statusCode: 404,
        message: 'Upload not found',
        errors: [],
      });
    }

    const usage = await findMediaUsage(upload.fileUrl);
    const force = String(req.query.force || '').toLowerCase() === 'true';
    const checkOnly = String(req.query.checkOnly || '').toLowerCase() === 'true';

    if (checkOnly) {
      return res.status(200).json({
        data: serializeUpload(upload, req),
        usage,
        inUse: usage.length > 0,
      });
    }

    if (usage.length > 0 && !force) {
      return res.status(409).json({
        message: 'This file appears to be in use. Confirm delete with force=true to proceed.',
        inUse: true,
        usage,
        data: serializeUpload(upload, req),
      });
    }

    if (isR2Configured()) {
      try {
        await deleteObjectKey(upload.fileName);
      } catch (_error) {
        // ignore missing object
      }
    }

    await upload.deleteOne();

    return res.status(200).json({
      message: 'Upload deleted successfully',
      warned: usage.length > 0,
      usage,
    });
  } catch (error) {
    return next(error);
  }
};

const getMediaFolders = async (_req, res, next) => {
  try {
    const folders = await Upload.distinct('folder');
    return res.status(200).json({
      data: (folders || []).filter(Boolean).sort(),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Register an already-uploaded R2 object into the Media Library (logo/hero helpers).
 * No-op if fileUrl already exists.
 */
const registerMediaRecord = async ({
  fileName,
  fileUrl,
  mimeType,
  originalName = '',
  fileSize = 0,
  buffer,
  altText = '',
  title = '',
  folder = 'general',
  mediaType,
}) => {
  if (!fileUrl) return null;
  const existing = await Upload.findOne({ fileUrl });
  if (existing) return existing;

  const dims =
    buffer && String(mimeType || '').startsWith('image/')
      ? getImageDimensions(buffer, mimeType)
      : { width: null, height: null };

  return Upload.create({
    fileName,
    fileUrl,
    type: mimeType || 'application/octet-stream',
    altText: String(altText || '').slice(0, 300),
    title: String(title || originalName || fileName).slice(0, 160),
    description: '',
    tags: [],
    folder,
    mediaType: inferMediaType(mimeType, mediaType),
    originalName: String(originalName || '').slice(0, 200),
    fileSize: Number(fileSize) || (buffer ? buffer.length : 0),
    width: dims.width,
    height: dims.height,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
};

module.exports = {
  uploadFile,
  uploadMediaFiles,
  getUploads,
  getUploadById,
  updateUpload,
  deleteUpload,
  getMediaFolders,
  serializeUpload,
  persistUploadedFile,
  registerMediaRecord,
  MEDIA_TYPES,
};
