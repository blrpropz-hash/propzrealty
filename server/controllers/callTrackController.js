const CallTrack = require('../models/CallTrack');
const { getClientIp } = require('../utils/activityLogger');

const parseClientTime = (time) => {
  if (!time) return undefined;
  const d = new Date(time);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

const VALID_CTA_TYPES = new Set(['call', 'whatsapp', 'book-visit', 'chatbot', 'other']);

/**
 * Public POST /api/track-call — no auth (used by fetch keepalive from site).
 * Body JSON: { project, ctaType, time, pageUrl, userAgent }
 */
exports.recordTrackCall = async (req, res) => {
  try {
    const { project, ctaType, time, pageUrl, userAgent, phone } = req.body || {};

    const safeCtaType = VALID_CTA_TYPES.has(String(ctaType || '')) ? String(ctaType) : 'other';
    const safePhone = String(phone || '').replace(/\D/g, '').slice(0, 15);

    await CallTrack.create({
      project: String(project || '').trim().slice(0, 500),
      ctaType: safeCtaType,
      clientTime: parseClientTime(time),
      pageUrl: String(pageUrl || '').slice(0, 2000),
      userAgent: String(userAgent || '').slice(0, 2000),
      phone: safePhone,
      ipAddress: getClientIp(req),
    });

    return res.status(204).end();
  } catch (err) {
    console.error('recordTrackCall', err);
    return res.status(204).end();
  }
};

/**
 * Admin GET /api/admin/call-tracks
 * Query: page, limit, ctaType, project (substring search)
 */
exports.getAdminCallTracks = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.ctaType && VALID_CTA_TYPES.has(String(req.query.ctaType))) {
      filter.ctaType = String(req.query.ctaType);
    }
    if (req.query.project) {
      const safe = String(req.query.project).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 100);
      filter.project = { $regex: safe, $options: 'i' };
    }

    const [items, total, typeCounts] = await Promise.all([
      CallTrack.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      CallTrack.countDocuments(filter),
      CallTrack.aggregate([
        { $group: { _id: '$ctaType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return res.status(200).json({
      data: items,
      page,
      limit,
      total,
      typeCounts,
    });
  } catch (err) {
    console.error('getAdminCallTracks', err);
    return res.status(500).json({ message: 'Failed to load call events' });
  }
};
