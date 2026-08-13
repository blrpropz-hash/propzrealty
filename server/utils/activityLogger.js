const UserActivity = require('../models/UserActivity');

const getClientIp = (req) => {
  if (!req) return '';
  // Prefer Express `req.ip`, which respects `app.set('trust proxy', …)`.
  // Do NOT prefer raw X-Forwarded-For / X-Real-IP from the client — those are spoofable
  // unless the reverse-proxy hop count is configured via TRUST_PROXY.
  const fromExpress = String(req.ip || '').trim();
  if (fromExpress) return fromExpress;
  return String(req.socket?.remoteAddress || '').trim();
};

const sanitizeSessionId = (value) => String(value || '').trim().slice(0, 120);

const logUserActivity = async ({ req, action, entityType, entityId, entityName, details, metadata, actor }) => {
  try {
    const actorId = actor?.id !== undefined
      ? (actor.id ? String(actor.id) : null)
      : (req?.user?._id ? String(req.user._id) : null);
    const actorName = actor?.name || req?.user?.name || (actorId ? 'User' : 'Guest');
    const sessionId = sanitizeSessionId(
      actor?.sessionId !== undefined ? actor.sessionId : (req?.body?.sessionId || req?.headers?.['x-activity-session-id'])
    );
    const ipAddress = getClientIp(req);
    const isAuthenticated = Boolean(actorId);

    await UserActivity.create({
      user: actorId,
      userName: actorName,
      action: String(action || '').trim() || 'unknown',
      entityType: String(entityType || '').trim() || 'unknown',
      entityId: entityId ? String(entityId) : '',
      entityName: entityName ? String(entityName) : '',
      details: details ? String(details) : '',
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
      ipAddress,
      sessionId,
      isAuthenticated,
    });
  } catch (error) {
    // Non-blocking by design: activity logging should not fail core API actions.
    console.error('Failed to write activity log:', error.message);
  }
};

module.exports = {
  logUserActivity,
  getClientIp,
  sanitizeSessionId,
};
