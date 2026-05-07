const { isR2Configured, getObjectStream } = require('../config/r2');
const { isValidUploadObjectKey } = require('../config/uploadMime');

const isNotFound = (err) =>
  err?.name === 'NoSuchKey' ||
  err?.Code === 'NoSuchKey' ||
  err?.$metadata?.httpStatusCode === 404;

/**
 * GET /uploads/:objectKey — stream object from R2 (public; keys are unguessable UUID filenames).
 */
const serveUploadObject = async (req, res, next) => {
  try {
    if (!isR2Configured()) {
      return next({
        statusCode: 503,
        message: 'Object storage is not configured',
        errors: [],
      });
    }

    const key = String(req.params.objectKey || '').trim();
    if (!isValidUploadObjectKey(key)) {
      return next({ statusCode: 404, message: 'Not found', errors: [] });
    }

    const out = await getObjectStream(key);
    const contentType = out.ContentType || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    if (out.ContentLength != null) {
      res.setHeader('Content-Length', String(out.ContentLength));
    }

    const body = out.Body;
    if (body && typeof body.pipe === 'function') {
      body.on('error', (err) => {
        if (!res.headersSent) next(err);
        else res.destroy(err);
      });
      body.pipe(res);
      return;
    }

    return next({ statusCode: 500, message: 'Unexpected object body', errors: [] });
  } catch (err) {
    if (isNotFound(err)) {
      return next({ statusCode: 404, message: 'Not found', errors: [] });
    }
    return next(err);
  }
};

module.exports = { serveUploadObject };
