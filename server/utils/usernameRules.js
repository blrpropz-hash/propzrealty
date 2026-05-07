/** Shared username validation for auth + OTP signup. */
const RESERVED_USERNAMES = new Set([
  'admin',
  'root',
  'support',
  'propz',
  'api',
  'www',
  'null',
  'undefined',
  'system',
]);

const USERNAME_RE = /^[a-z0-9_]{3,32}$/;

function isValidUsername(value) {
  const u = String(value || '').trim().toLowerCase();
  if (!USERNAME_RE.test(u)) return false;
  if (RESERVED_USERNAMES.has(u)) return false;
  return true;
}

function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase();
}

module.exports = {
  RESERVED_USERNAMES,
  USERNAME_RE,
  isValidUsername,
  normalizeUsername,
};
