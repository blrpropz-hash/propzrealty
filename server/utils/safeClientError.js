/**
 * Task 6 — sanitize client-facing errors without changing auth/validation contracts.
 * Detailed diagnostics belong in server logs only.
 */

const GENERIC_SERVER_MESSAGE = 'Something went wrong. Please try again.';

const STATUS_DEFAULT_MESSAGES = {
  400: 'Invalid request',
  401: 'Invalid credentials',
  403: 'Access denied',
  404: 'Resource not found',
  409: 'Conflict',
  413: 'Payload too large',
  415: 'Unsupported media type',
  422: 'Invalid request',
  429: 'Too many requests',
  502: 'Upstream service unavailable. Please try again.',
  503: 'Service temporarily unavailable. Please try again.',
};

/** Patterns that must never appear in API responses. */
const SENSITIVE_MESSAGE_RE =
  /(?:at\s+\S+\s+\(|^\s*at\s+\S+)|(?:\/(?:Users|home|var\/www|app|tmp|opt)\/)|(?:[A-Za-z]:\\)|(?:node_modules[/\\])|(?:mongodb(?:\+srv)?:\/\/)|(?:postgres(?:ql)?:\/\/)|(?:mysql:\/\/)|(?:redis:\/\/)|(?:-----BEGIN[A-Z0-9 ]*PRIVATE KEY-----)|(?:AKIA[0-9A-Z]{16})|(?:(?:api[_-]?key|secret|password|authorization|bearer|access[_-]?token)\s*[:=])/i;

const looksSensitive = (value) => {
  const text = String(value || '');
  if (!text) return false;
  if (text.length > 500) return true;
  if (SENSITIVE_MESSAGE_RE.test(text)) return true;
  if (text.includes('\n') && /Error:|TypeError:|MongoServerError:|FirebaseError:/i.test(text)) {
    return true;
  }
  return false;
};

const defaultMessageForStatus = (statusCode) => {
  if (statusCode >= 500) return GENERIC_SERVER_MESSAGE;
  return STATUS_DEFAULT_MESSAGES[statusCode] || 'Request failed';
};

/**
 * Plain objects from `next({ statusCode, message })` are treated as intentional API errors.
 * Error instances with statusCode < 500 are also treated as intentional unless sensitive.
 */
const isPlainObjectError = (err) => {
  if (!err || typeof err !== 'object') return false;
  if (err instanceof Error) return false;
  const proto = Object.getPrototypeOf(err);
  return proto === Object.prototype || proto === null;
};

const sanitizeMessageList = (errors) => {
  if (!Array.isArray(errors)) return [];
  return errors
    .map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item.message === 'string') return item.message;
      return '';
    })
    .map((msg) => String(msg || '').trim())
    .filter(Boolean)
    .map((msg) => (looksSensitive(msg) ? 'Invalid value' : msg))
    .slice(0, 50);
};

/**
 * Normalize any thrown/next()'d value into a safe client payload.
 * Never includes stack or provider internals for 5xx.
 */
const toSafeClientError = (err) => {
  if (!err) {
    return {
      statusCode: 500,
      message: GENERIC_SERVER_MESSAGE,
      errors: [],
    };
  }

  if (err.name === 'CastError') {
    return {
      statusCode: 400,
      message: 'Invalid resource id',
      errors: [],
    };
  }

  if (err.name === 'ValidationError' && err.errors) {
    return {
      statusCode: 400,
      message: 'Validation failed',
      errors: sanitizeMessageList(Object.values(err.errors)),
    };
  }

  if (err.code === 11000) {
    const keys = Object.keys(err.keyValue || {});
    return {
      statusCode: 409,
      message: 'Duplicate value error',
      errors: keys.map((key) => `${key} already exists`).slice(0, 20),
    };
  }

  const statusCode = Number(err.statusCode) || Number(err.status) || 500;
  const rawMessage = typeof err.message === 'string' ? err.message.trim() : '';
  const errors = sanitizeMessageList(err.errors);

  if (statusCode >= 500) {
    return {
      statusCode,
      message: GENERIC_SERVER_MESSAGE,
      errors: [],
    };
  }

  const intentional = isPlainObjectError(err) || err.expose === true || err instanceof Error;
  if (intentional && rawMessage && !looksSensitive(rawMessage)) {
    return {
      statusCode,
      message: rawMessage,
      errors,
    };
  }

  return {
    statusCode,
    message: defaultMessageForStatus(statusCode),
    errors,
  };
};

/** Safe per-file upload failure text (R2/S3/fs must not leak). */
const safeUploadFailureMessage = (err) => {
  const raw = err && err.message ? String(err.message) : '';
  if (!raw || looksSensitive(raw)) return 'Upload failed';
  if (/only (pdf|jpg|jpeg|png|webp)/i.test(raw)) return raw;
  if (/file too large|too large|limit/i.test(raw)) return 'File too large';
  if (/not configured|object storage/i.test(raw)) return 'Object storage is not configured';
  if (/invalid|unsupported|not allowed|mime/i.test(raw)) return raw.length < 160 ? raw : 'Upload failed';
  return 'Upload failed';
};

/** Safe message for Google/Claude import user errors (400 only). */
const safeImportClientMessage = (err, fallback = GENERIC_SERVER_MESSAGE) => {
  const raw = err && err.message ? String(err.message).trim() : '';
  if (!raw || looksSensitive(raw)) return fallback;
  if (/invalid|could not|share|read any content|reach google|upload a \.docx|no import source|provide a file/i.test(raw)) {
    return raw.length <= 200 ? raw : fallback;
  }
  return fallback;
};

const redactForLog = (value) => {
  if (value == null) return value;
  if (typeof value === 'string') {
    return value
      .replace(/(Bearer\s+)[^\s]+/gi, '$1[REDACTED]')
      .replace(/(password|token|secret|api[_-]?key|private[_-]?key)\s*[:=]\s*["']?[^"',\s]+/gi, '$1=[REDACTED]')
      .replace(/mongodb(?:\+srv)?:\/\/[^\s'"]+/gi, 'mongodb://[REDACTED]');
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactForLog(value.message),
      code: value.code,
      statusCode: value.statusCode,
    };
  }
  return value;
};

module.exports = {
  GENERIC_SERVER_MESSAGE,
  STATUS_DEFAULT_MESSAGES,
  looksSensitive,
  defaultMessageForStatus,
  toSafeClientError,
  sanitizeMessageList,
  safeUploadFailureMessage,
  safeImportClientMessage,
  redactForLog,
};
