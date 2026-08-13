const {
  GENERIC_SERVER_MESSAGE,
  toSafeClientError,
  redactForLog,
} = require('../utils/safeClientError');

const notFound = (_req, res) => {
  return res.status(404).json({
    message: 'Route not found',
    errors: [],
  });
};

const errorHandler = (err, _req, res, _next) => {
  if (err && err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({
      message: 'Origin not allowed by CORS',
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
      message: 'Upload failed',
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

  const safe = toSafeClientError(err);

  if (safe.statusCode >= 500) {
    console.error('Unhandled server error:', redactForLog(err));
    if (err && err.stack) {
      console.error(err.stack);
    }
  }

  return res.status(safe.statusCode).json({
    message: safe.message || GENERIC_SERVER_MESSAGE,
    errors: Array.isArray(safe.errors) ? safe.errors : [],
  });
};

module.exports = {
  notFound,
  errorHandler,
};
