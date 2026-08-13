const ActiveSession = require('../models/ActiveSession');
const PageVisit = require('../models/PageVisit');
const CallTrack = require('../models/CallTrack');
const { getClientIp, sanitizeSessionId } = require('../utils/activityLogger');

const SKIP_PATH_PREFIXES = ['/admin', '/developer'];

const shouldSkipPath = (path) => {
  const p = String(path || '').trim();
  return SKIP_PATH_PREFIXES.some((prefix) => p === prefix || p.startsWith(`${prefix}/`));
};

exports.recordPageVisit = async (req, res) => {
  try {
    const body = req.body || {};
    const path = String(body.path || '/').trim().slice(0, 500) || '/';
    if (shouldSkipPath(path)) {
      return res.status(204).end();
    }

    const sessionId = sanitizeSessionId(body.sessionId || req.headers['x-activity-session-id']);
    const durationSeconds = Math.max(0, Math.min(Number(body.durationSeconds) || 0, 7200));

    // Identity must come from verified JWT only — never trust client body fields.
    const buyer = req.user && req.user.role === 'user' ? req.user : null;
    const isAuthenticated = Boolean(buyer);
    const userName = isAuthenticated
      ? String(buyer.name || 'User').trim().slice(0, 120) || 'User'
      : 'Guest';
    const phone = isAuthenticated
      ? String(buyer.phone || '').replace(/\D/g, '').slice(0, 15)
      : '';

    await PageVisit.create({
      path,
      pageUrl: String(body.pageUrl || '').slice(0, 2000),
      referrer: String(body.referrer || '').slice(0, 2000),
      userAgent: String(body.userAgent || req.headers['user-agent'] || '').slice(0, 2000),
      ipAddress: getClientIp(req),
      sessionId,
      durationSeconds,
      isAuthenticated,
      userName,
      phone,
    });

    return res.status(204).end();
  } catch (err) {
    console.error('recordPageVisit', err);
    return res.status(204).end();
  }
};

exports.getAdminActiveSessions = async (req, res) => {
  try {
    const windowMinutes = Math.min(Math.max(parseInt(req.query.windowMinutes, 10) || 15, 1), 120);
    const activeSince = new Date(Date.now() - windowMinutes * 60 * 1000);
    const role = String(req.query.role || '').trim();

    const filter = { lastSeenAt: { $gte: activeSince } };
    if (role === 'guest') filter.isAuthenticated = false;
    if (role === 'user') filter.isAuthenticated = true;

    const [items, total] = await Promise.all([
      ActiveSession.find(filter).sort({ lastSeenAt: -1 }).limit(200).lean(),
      ActiveSession.countDocuments(filter),
    ]);

    return res.status(200).json({
      data: items,
      total,
      windowMinutes,
    });
  } catch (err) {
    console.error('getAdminActiveSessions', err);
    return res.status(500).json({ message: 'Failed to load active sessions' });
  }
};

exports.getAdminPageVisits = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 300);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.guestOnly === '1' || req.query.guestOnly === 'true') {
      filter.isAuthenticated = false;
    }
    if (req.query.ip) {
      const ip = String(req.query.ip).trim().slice(0, 64);
      if (ip) filter.ipAddress = ip;
    }
    if (req.query.sessionId) {
      const sid = sanitizeSessionId(req.query.sessionId);
      if (sid) filter.sessionId = sid;
    }
    if (req.query.path) {
      const safe = String(req.query.path).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 100);
      filter.path = { $regex: safe, $options: 'i' };
    }

    const [items, total, guestCount] = await Promise.all([
      PageVisit.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      PageVisit.countDocuments(filter),
      PageVisit.countDocuments({ ...filter, isAuthenticated: false }),
    ]);

    return res.status(200).json({
      data: items,
      page,
      limit,
      total,
      guestCount,
    });
  } catch (err) {
    console.error('getAdminPageVisits', err);
    return res.status(500).json({ message: 'Failed to load page visits' });
  }
};

exports.getAdminUniqueVisitorIps = async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
    const guestOnly = req.query.guestOnly === '1' || req.query.guestOnly === 'true';
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const visitMatch = {
      createdAt: { $gte: since },
      ipAddress: { $nin: ['', null] },
    };
    if (guestOnly) visitMatch.isAuthenticated = false;

    const [fromVisits, fromSessions, fromCtas] = await Promise.all([
      PageVisit.aggregate([
        { $match: visitMatch },
        {
          $group: {
            _id: '$ipAddress',
            visits: { $sum: 1 },
            firstSeen: { $min: '$createdAt' },
            lastSeen: { $max: '$createdAt' },
            paths: { $addToSet: '$path' },
            sessions: { $addToSet: '$sessionId' },
            isGuest: { $max: { $cond: [{ $eq: ['$isAuthenticated', false] }, 1, 0] } },
          },
        },
        { $sort: { lastSeen: -1 } },
      ]),
      ActiveSession.aggregate([
        {
          $match: {
            lastSeenAt: { $gte: since },
            ipAddress: { $nin: ['', null] },
            ...(guestOnly ? { isAuthenticated: false } : {}),
          },
        },
        {
          $group: {
            _id: '$ipAddress',
            sessions: { $sum: 1 },
            lastSeen: { $max: '$lastSeenAt' },
            currentPath: { $last: '$currentPath' },
          },
        },
      ]),
      CallTrack.aggregate([
        {
          $match: {
            createdAt: { $gte: since },
            ipAddress: { $nin: ['', null] },
          },
        },
        {
          $group: {
            _id: '$ipAddress',
            ctaClicks: { $sum: 1 },
            lastCta: { $max: '$createdAt' },
            ctaTypes: { $addToSet: '$ctaType' },
          },
        },
      ]),
    ]);

    const ctaByIp = new Map(fromCtas.map((row) => [row._id, row]));
    const sessionByIp = new Map(fromSessions.map((row) => [row._id, row]));
    const visitByIp = new Map(fromVisits.map((row) => [row._id, row]));

    const allIps = new Set([
      ...fromVisits.map((r) => r._id),
      ...fromSessions.map((r) => r._id),
    ]);

    const data = [...allIps]
      .filter(Boolean)
      .map((ip) => {
        const visit = visitByIp.get(ip);
        const session = sessionByIp.get(ip);
        const cta = ctaByIp.get(ip);
        const paths = (visit?.paths || []).filter(Boolean).slice(0, 8);
        return {
          ipAddress: ip,
          pageViews: visit?.visits || 0,
          sessionCount: visit?.sessions?.length || session?.sessions || 0,
          firstSeen: visit?.firstSeen || session?.lastSeen || null,
          lastSeen: visit?.lastSeen || session?.lastSeen || null,
          lastPath: paths[0] || session?.currentPath || '',
          paths,
          isGuest: visit ? Boolean(visit.isGuest) : !guestOnly,
          ctaClicks: cta?.ctaClicks || 0,
          ctaTypes: cta?.ctaTypes || [],
          lastCta: cta?.lastCta || null,
        };
      })
      .sort((a, b) => {
        const ta = new Date(b.lastSeen || 0).getTime();
        const tb = new Date(a.lastSeen || 0).getTime();
        return ta - tb;
      });

    const withCta = data.filter((row) => row.ctaClicks > 0).length;

    return res.status(200).json({
      data,
      totalUniqueIps: data.length,
      totalPageViews: data.reduce((sum, row) => sum + row.pageViews, 0),
      ipsWithCtaClicks: withCta,
      days,
      guestOnly,
      ipList: data.map((row) => row.ipAddress),
    });
  } catch (err) {
    console.error('getAdminUniqueVisitorIps', err);
    return res.status(500).json({ message: 'Failed to load unique visitor IPs' });
  }
};
