/**
 * Shared revision-history helpers for project layouts, CmsPages, blogs, and the homepage.
 * Best-effort: failures are logged but never block the primary publish action.
 */

const PageRevision = require('../../models/PageRevision');

const MAX_LISTED_REVISIONS = 50;

/**
 * @param {{ targetType: 'projectLayout'|'cmsPage'|'blog'|'homepage', targetId?: any, snapshot: object, actor?: any, note?: string }} params
 */
const saveRevision = async ({ targetType, targetId = null, snapshot, actor = null, note = '' }) => {
  try {
    if (!targetType || !snapshot) return null;
    return await PageRevision.create({
      targetType,
      targetId,
      snapshot,
      actor: actor || null,
      note: String(note || '').trim().slice(0, 300),
    });
  } catch (err) {
    console.error('[cms/revisions] Failed to save revision:', err?.message || err);
    return null;
  }
};

/**
 * @param {{ targetType: string, targetId?: any, limit?: number }} params
 */
const listRevisions = async ({ targetType, targetId = null, limit = MAX_LISTED_REVISIONS }) => {
  try {
    if (!targetType) return [];
    const query = { targetType };
    if (targetId !== null && targetId !== undefined) query.targetId = targetId;
    return await PageRevision.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || MAX_LISTED_REVISIONS, 200))
      .lean();
  } catch (err) {
    console.error('[cms/revisions] Failed to list revisions:', err?.message || err);
    return [];
  }
};

module.exports = {
  saveRevision,
  listRevisions,
};
