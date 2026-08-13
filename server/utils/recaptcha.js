const RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';

const getRecaptchaSecret = () => String(process.env.RECAPTCHA_SECRET_KEY || '').trim();

const getRecaptchaMinScore = () => {
  const raw = Number(process.env.RECAPTCHA_MIN_SCORE);
  if (!Number.isFinite(raw)) return 0.5;
  return Math.min(0.9, Math.max(0.1, raw));
};

const isRecaptchaEnabled = () => Boolean(getRecaptchaSecret());

const getClientIp = (req) => {
  // Prefer Express `req.ip` (honors TRUST_PROXY). Avoid trusting raw XFF alone.
  const fromExpress = String(req?.ip || '').trim();
  if (fromExpress) return fromExpress;
  return String(req?.socket?.remoteAddress || '').trim();
};

const verifyRecaptchaToken = async ({ token, ip, expectedAction }) => {
  const secret = getRecaptchaSecret();
  if (!secret) return { ok: true, skipped: true };

  const response = await fetch(RECAPTCHA_VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      secret,
      response: String(token || '').trim(),
      remoteip: String(ip || '').trim(),
    }),
  });

  if (!response.ok) {
    return { ok: false, message: 'Security verification service unavailable' };
  }

  const body = await response.json();
  if (!body || body.success !== true) {
    return { ok: false, message: 'Security verification failed' };
  }

  const actualAction = String(body.action || '').trim();
  if (expectedAction && actualAction && actualAction !== expectedAction) {
    return { ok: false, message: 'Security verification action mismatch' };
  }

  const score = Number(body.score);
  if (Number.isFinite(score) && score < getRecaptchaMinScore()) {
    return { ok: false, message: 'Security verification score too low' };
  }

  return { ok: true, skipped: false };
};

module.exports = {
  isRecaptchaEnabled,
  getClientIp,
  verifyRecaptchaToken,
};
