/**
 * Base URL for links to this API (uploads, OG image resolution).
 * Prefer API_URL in production so URLs stay correct behind reverse proxies.
 */
function getPublicApiBaseUrl(req) {
  const fromEnv = String(process.env.API_URL || '').trim().replace(/\/+$/, '');
  if (fromEnv) return fromEnv;
  const host = req.get('host');
  if (!host) return `${req.protocol}://127.0.0.1`;
  return `${req.protocol}://${host}`;
}

module.exports = { getPublicApiBaseUrl };
