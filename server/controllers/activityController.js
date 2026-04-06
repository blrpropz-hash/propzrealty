const UserActivity = require('../models/UserActivity');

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
        'auth.login',
        'auth.register',
        'auth.logout',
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

module.exports = {
  getActivities,
  getUserActivities,
};
