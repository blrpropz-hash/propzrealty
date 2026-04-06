const UserActivity = require('../models/UserActivity');

const logUserActivity = async ({ req, action, entityType, entityId, entityName, details, metadata }) => {
  try {
    const actorId = req?.user?._id ? String(req.user._id) : null;
    const actorName = req?.user?.name || 'System';

    await UserActivity.create({
      user: actorId,
      userName: actorName,
      action: String(action || '').trim() || 'unknown',
      entityType: String(entityType || '').trim() || 'unknown',
      entityId: entityId ? String(entityId) : '',
      entityName: entityName ? String(entityName) : '',
      details: details ? String(details) : '',
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
    });
  } catch (error) {
    // Non-blocking by design: activity logging should not fail core API actions.
    console.error('Failed to write activity log:', error.message);
  }
};

module.exports = {
  logUserActivity,
};
