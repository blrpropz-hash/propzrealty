const Upload = require('../models/Upload');
const { isR2Configured, putObjectBuffer, deleteObjectKey } = require('../config/r2');
const { buildStoredFilename } = require('../config/uploadMime');
const { getPublicApiBaseUrl } = require('../lib/publicApiBaseUrl');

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

    const fileName = buildStoredFilename(req.file);
    await putObjectBuffer(fileName, req.file.buffer, req.file.mimetype);

    const fileUrl = `${getPublicApiBaseUrl(req)}/uploads/${fileName}`;

    const upload = await Upload.create({
      fileName,
      fileUrl,
      type: req.file.mimetype,
      altText: req.body.altText || '',
    });

    return res.status(201).json({
      message: 'File uploaded successfully',
      data: upload,
    });
  } catch (error) {
    return next(error);
  }
};

const getUploads = async (_req, res, next) => {
  try {
    const uploads = await Upload.find().sort({ createdAt: -1 });

    return res.status(200).json({
      data: uploads,
    });
  } catch (error) {
    return next(error);
  }
};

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
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  uploadFile,
  getUploads,
  deleteUpload,
};
