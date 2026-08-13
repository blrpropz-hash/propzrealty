const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');
const { isValidUploadObjectKey } = require('./uploadMime');
const { validateUploadContent, MEDIA_KINDS } = require('../utils/fileContentValidation');

let client;

function getR2Endpoint() {
  const override = String(process.env.R2_ENDPOINT || '').trim().replace(/\/+$/, '');
  if (override) return override;
  const account = String(process.env.R2_ACCOUNT_ID || '').trim();
  if (!account) return '';
  const jurisdiction = String(process.env.R2_JURISDICTION || '').trim().toLowerCase();
  if (jurisdiction === 'eu') return `https://${account}.eu.r2.cloudflarestorage.com`;
  if (jurisdiction === 'fedramp') return `https://${account}.fedramp.r2.cloudflarestorage.com`;
  return `https://${account}.r2.cloudflarestorage.com`;
}

function getBucket() {
  return String(process.env.R2_BUCKET || '').trim();
}

function isR2Configured() {
  return Boolean(
    String(process.env.R2_ACCESS_KEY_ID || '').trim() &&
      String(process.env.R2_SECRET_ACCESS_KEY || '').trim() &&
      getBucket() &&
      getR2Endpoint()
  );
}

function getS3Client() {
  if (!isR2Configured()) {
    throw new Error(
      'R2 is not configured (set R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)'
    );
  }
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: getR2Endpoint(),
      credentials: {
        accessKeyId: String(process.env.R2_ACCESS_KEY_ID).trim(),
        secretAccessKey: String(process.env.R2_SECRET_ACCESS_KEY).trim(),
      },
    });
  }
  return client;
}

/**
 * Upload bytes to R2 only after object-key + content checks.
 * HTTP callers should still validate earlier; this is the last gate.
 * @param {object} [options]
 * @param {boolean} [options.skipContentValidation] — only for trusted internal tooling
 * @param {string} [options.originalname]
 * @param {Set|string[]} [options.allowedKinds]
 */
async function putObjectBuffer(key, body, contentType, options = {}) {
  if (!isValidUploadObjectKey(key)) {
    const err = new Error('Invalid upload object key');
    err.statusCode = 400;
    throw err;
  }

  if (!options.skipContentValidation) {
    const buffer = Buffer.isBuffer(body) ? body : Buffer.from(body);
    validateUploadContent({
      buffer,
      mimetype: contentType,
      originalname: options.originalname || key,
      allowedKinds: options.allowedKinds || MEDIA_KINDS,
      // Object keys use server-generated extensions; don't require original client name.
      requireExtensionMatch: Boolean(options.originalname),
    });
  }

  const c = getS3Client();
  await c.send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: key,
      Body: body,
      ContentType: contentType || 'application/octet-stream',
    })
  );
}

async function deleteObjectKey(key) {
  const c = getS3Client();
  await c.send(new DeleteObjectCommand({ Bucket: getBucket(), Key: key }));
}

async function getObjectStream(key) {
  const c = getS3Client();
  return c.send(new GetObjectCommand({ Bucket: getBucket(), Key: key }));
}

module.exports = {
  isR2Configured,
  getS3Client,
  getR2Endpoint,
  getBucket,
  putObjectBuffer,
  deleteObjectKey,
  getObjectStream,
};
