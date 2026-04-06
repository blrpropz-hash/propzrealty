const { isProduction } = require('../config/env');

const notFound = (_req, res) => {
  return res.status(404).json({
    message: 'Route not found',
    errors: [],
  });
};

const errorHandler = (err, _req, res, _next) => {
  if (err && err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({
      message: err.message,
      errors: [],
    });
  }

  if (err && err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'File too large for this upload endpoint or blocked by hosting/proxy limits.',
        errors: [],
      });
    }

    return res.status(400).json({
      message: err.message || 'Upload failed',
      errors: [],
    });
  }

  if (
    err &&
    err.message &&
    (/Only PDF, JPEG, PNG, or WEBP files are accepted/.test(err.message) ||
      /Only JPG, PNG, or WEBP files are accepted/.test(err.message))
  ) {
    return res.status(400).json({
      message: err.message,
      errors: [],
    });
  }

  if (err && err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: Object.values(err.errors).map((item) => item.message),
    });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({
      message: 'Duplicate value error',
      errors: Object.keys(err.keyValue || {}).map((key) => `${key} already exists`),
    });
  }

  const statusCode = err.statusCode || 500;

  if (statusCode >= 500) {
    console.error('Unhandled server error:', err);
  }

  const defaultMessage = statusCode >= 500 ? 'Server Error' : (err.message || 'Request failed');
  const message = isProduction && statusCode >= 500 ? 'Internal server error' : defaultMessage;

  return res.status(statusCode).json({
    message,
    errors: Array.isArray(err.errors) ? err.errors : [],
  });
};

module.exports = {
  notFound,
  errorHandler,
};