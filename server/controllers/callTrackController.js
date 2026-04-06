const CallTrack = require('../models/CallTrack');

const parseClientTime = (time) => {
  if (!time) return undefined;
  const d = new Date(time);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/**
 * Public POST /api/track-call — no auth (used by sendBeacon from site / static pages).
 */
exports.recordTrackCall = async (req, res) => {
  try {
    const { project, time, pageUrl, userAgent } = req.body || {};
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
      req.ip ||
      '';

    await CallTrack.create({
      project: String(project || '').trim().slice(0, 500),
      clientTime: parseClientTime(time),
      pageUrl: String(pageUrl || '').slice(0, 2000),
      userAgent: String(userAgent || '').slice(0, 2000),
      ip: String(ip).slice(0, 200),
    });

    return res.status(204).end();
  } catch (err) {
    console.error('recordTrackCall', err);
    // Still 204 so sendBeacon clients are not confused; check server logs if events are missing.
    return res.status(204).end();
  }
};

/**
 * Admin GET /api/admin/call-tracks
 */
exports.getAdminCallTracks = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      CallTrack.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      CallTrack.countDocuments(),
    ]);

    return res.status(200).json({
      data: items,
      page,
      limit,
      total,
    });
  } catch (err) {
    console.error('getAdminCallTracks', err);
    return res.status(500).json({ message: 'Failed to load call events' });
  }
};
