const fs = require('fs/promises');
const path = require('path');
const Upload = require('../models/Upload');

const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['File is required'],
      });
    }

    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

    const upload = await Upload.create({
      fileName: req.file.filename,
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

    const filePath = path.join(__dirname, '..', 'uploads', upload.fileName);

    try {
      await fs.unlink(filePath);
    } catch (_error) {
      // ignore missing file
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