const UserActivity = require('../models/UserActivity');
const ActiveSession = require('../models/ActiveSession');

const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.max(parseInt(query.limit, 10) || 20, 1);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const buildFilter = (query, overrides = {}) => {
  const filter = {};
  const resolvedUserId = overrides.userId || query.userId;
  const resolvedAction = overrides.action || query.action;
  const resolvedEntityType = overrides.entityType || query.entityType;
  const resolvedSearch = overrides.search || query.search;

  if (!resolvedAction) {
    filter.action = {
      $nin: [
        'shortlist.update',
        'saved-search.update',
        'test.action',
      ],
    };
  }

  if (resolvedUserId) {
    filter.user = resolvedUserId;
  }

  if (resolvedAction) {
    filter.action = resolvedAction;
  }

  if (resolvedEntityType) {
    filter.entityType = resolvedEntityType;
  }

  if (resolvedSearch) {
    filter.$or = [
      { userName: { $regex: resolvedSearch, $options: 'i' } },
      { details: { $regex: resolvedSearch, $options: 'i' } },
      { entityName: { $regex: resolvedSearch, $options: 'i' } },
      { action: { $regex: resolvedSearch, $options: 'i' } },
        { ipAddress: { $regex: resolvedSearch, $options: 'i' } },
    ];
  }

  return filter;
};

const getActivities = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = buildFilter(req.query);

    const [data, totalItems] = await Promise.all([
      UserActivity.find(filter)
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      UserActivity.countDocuments(filter),
    ]);

    return res.status(200).json({
      data,
      page,
      totalPages: Math.ceil(totalItems / limit) || 1,
      totalItems,
    });
  } catch (error) {
    return next(error);
  }
};

const getUserActivities = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = buildFilter(req.query, { userId: req.params.id });

    const [data, totalItems] = await Promise.all([
      UserActivity.find(filter)
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      UserActivity.countDocuments(filter),
    ]);

    return res.status(200).json({
      data,
      page,
      totalPages: Math.ceil(totalItems / limit) || 1,
      totalItems,
    });
  } catch (error) {
    return next(error);
  }
};

const getRealtimeSummary = async (_req, res, next) => {
  try {
    const activeSince = new Date(Date.now() - 5 * 60 * 1000);

    const [activeUsersNow, activeGuestsNow, topActiveUsers] = await Promise.all([
      ActiveSession.countDocuments({
        role: 'user',
        lastSeenAt: { $gte: activeSince },
      }),
      ActiveSession.countDocuments({
        role: 'guest',
        lastSeenAt: { $gte: activeSince },
      }),
      ActiveSession.aggregate([
        {
          $match: {
            role: 'user',
            user: { $ne: null },
            lastSeenAt: { $gte: activeSince },
          },
        },
        { $sort: { lastSeenAt: -1 } },
        {
          $group: {
            _id: '$user',
            userName: { $first: '$userName' },
            currentPath: { $first: '$currentPath' },
            lastSeenAt: { $first: '$lastSeenAt' },
          },
        },
        { $limit: 50 },
      ]),
    ]);

    return res.status(200).json({
      data: {
        activeWindowMinutes: 5,
        activeUsersNow,
        activeGuestsNow,
        activeVisitorsNow: activeUsersNow + activeGuestsNow,
        topActiveUsers,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getActivities,
  getUserActivities,
  getRealtimeSummary,
};
