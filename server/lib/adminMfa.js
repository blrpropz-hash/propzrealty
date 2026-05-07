const speakeasy = require('speakeasy');

const ADMIN_MFA_ISSUER = 'Propz Realty Admin';

const normalizeOtpCode = (value) => String(value || '').replace(/\D/g, '').slice(0, 6);

const normalizeBackupCode = (value) =>
  String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

const createBackupCodes = (count = 8) =>
  Array.from({ length: count }, () =>
    `${Math.random().toString(36).slice(2, 6)}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase(),
  );

const generateSetupSecret = (label) =>
  speakeasy.generateSecret({
    name: `${ADMIN_MFA_ISSUER}:${String(label || 'admin')}`,
    issuer: ADMIN_MFA_ISSUER,
    length: 20,
  });

const verifyTotp = (base32Secret, token) => {
  const normalizedToken = normalizeOtpCode(token);
  if (!base32Secret || normalizedToken.length !== 6) return false;
  return speakeasy.totp.verify({
    secret: base32Secret,
    encoding: 'base32',
    token: normalizedToken,
    window: 1,
  });
};

module.exports = {
  ADMIN_MFA_ISSUER,
  normalizeOtpCode,
  normalizeBackupCode,
  createBackupCodes,
  generateSetupSecret,
  verifyTotp,
};
