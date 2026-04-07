const admin = require('firebase-admin');

/**
 * Parse the Firebase private key from env with maximum Hostinger compatibility.
 *
 * Priority:
 *  1. FIREBASE_PRIVATE_KEY (raw) — tried first; handles literal \n sequences
 *  2. FIREBASE_PRIVATE_KEY_BASE64 — base64 fallback if raw key is absent
 */
const parsePrivateKey = (raw, rawBase64) => {
  // Try raw key first — this is the most reliable on Hostinger when stored in hPanel
  if (raw) {
    let key = raw.trim();
    // Strip surrounding quotes that some hosts add (e.g. "key" or 'key')
    key = key.replace(/^["']|["']$/g, '');
    // Replace literal \n and \\n sequences with real newlines
    key = key.replace(/\\n/g, '\n');

    if (key.includes('BEGIN PRIVATE KEY')) {
      // Hostinger hPanel silently truncates long env var values.
      // The key body ends with base64 padding (==) and is intact,
      // but the -----END PRIVATE KEY----- footer gets cut off.
      // Detect and restore it automatically.
      if (!key.includes('END PRIVATE KEY')) {
        key = key.trimEnd() + '\n-----END PRIVATE KEY-----\n';
      }
      return key;
    }
  }

  // Fallback: base64-encoded PEM (only used when raw key is missing)
  if (rawBase64) {
    try {
      const decoded = Buffer.from(rawBase64.trim(), 'base64').toString('utf8');
      if (decoded.includes('BEGIN PRIVATE KEY')) return decoded;
    } catch {
      // ignore decode errors
    }
  }

  return undefined;
};

const getFirebaseAdmin = () => {
  // Use admin.apps.length — the authoritative check, immune to module-cache issues
  if (admin.apps.length > 0) {
    return admin;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = parsePrivateKey(
    process.env.FIREBASE_PRIVATE_KEY,
    process.env.FIREBASE_PRIVATE_KEY_BASE64,
  );

  if (!projectId || !clientEmail || !privateKey) {
    const missing = [
      !projectId && 'FIREBASE_PROJECT_ID',
      !clientEmail && 'FIREBASE_CLIENT_EMAIL',
      !privateKey && 'FIREBASE_PRIVATE_KEY',
    ].filter(Boolean).join(', ');
    throw new Error(`Firebase Admin credentials missing in environment: ${missing}`);
  }

  try {
    admin.initializeApp({
      credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
    });
  } catch (err) {
    // "already exists" means another module already initialised — safe to ignore
    if (!String(err.message).includes('already exists')) {
      throw err;
    }
  }

  return admin;
};

module.exports = { getFirebaseAdmin };
