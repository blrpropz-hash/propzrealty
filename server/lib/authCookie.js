const COOKIE_NAME = 'propz_access';

const cookieBaseOptions = () => {
  const secure = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
  };
};

function setAuthCookie(res, token) {
  const value = String(token || '').trim();
  if (!value) return;

  res.cookie(COOKIE_NAME, value, {
    ...cookieBaseOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieBaseOptions());
}

/**
 * Prefer HttpOnly cookie; keep Authorization: Bearer fallback for tooling / gradual migration.
 */
function getJwtFromRequest(req) {
  const cookieVal = req.cookies && typeof req.cookies[COOKIE_NAME] === 'string' ? req.cookies[COOKIE_NAME] : '';
  const fromCookie = String(cookieVal || '').trim();
  if (fromCookie) return fromCookie;

  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  return bearer && String(bearer).trim() ? String(bearer).trim() : null;
}

module.exports = {
  AUTH_COOKIE_NAME: COOKIE_NAME,
  setAuthCookie,
  clearAuthCookie,
  getJwtFromRequest,
};
