const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Project = require('../models/Project');
const { logUserActivity } = require('../utils/activityLogger');
const { isPasswordAuthDisabled } = require('../config/env');

const createToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  phone: user.phone,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const normalizeShortlist = (shortlist) => {
  if (!Array.isArray(shortlist)) {
    return [];
  }

  return [...new Set(shortlist.map((item) => String(item || '').trim()).filter(Boolean))];
};

const normalizeSavedSearches = (savedSearches) => {
  if (!Array.isArray(savedSearches)) {
    return [];
  }

  return savedSearches
    .map((entry) => {
      const name = String(entry?.name || '').trim();
      const filters = entry?.filters || {};

      if (!name) {
        return null;
      }

      const priceMin = Number(filters.priceMin);
      const priceMax = Number(filters.priceMax);

      return {
        name,
        filters: {
          type: String(filters.type || 'all').trim() || 'all',
          status: String(filters.status || 'all').trim() || 'all',
          area: String(filters.area || 'all').trim() || 'all',
          bhk: String(filters.bhk || 'all').trim() || 'all',
          possession: String(filters.possession || 'all').trim() || 'all',
          searchQuery: String(filters.searchQuery || '').trim(),
          priceMin: Number.isFinite(priceMin) ? Math.max(0, Math.min(500, priceMin)) : 0,
          priceMax: Number.isFinite(priceMax) ? Math.max(0, Math.min(500, priceMax)) : 500,
        },
        createdAt: entry?.createdAt ? new Date(entry.createdAt) : new Date(),
      };
    })
    .filter(Boolean)
    .slice(0, 20);
};

const allowedTrackedActions = new Set([
  'compare.add',
  'compare.remove',
  'compare.clear',
  'filter.apply',
  'shortlist.add',
  'shortlist.remove',
  'chatbot.session.start',
  'chatbot.preset.apply',
  'chatbot.search.submit',
  'chatbot.project.open',
]);

const sanitizeShortText = (value, maxLength = 120) => String(value || '').trim().slice(0, maxLength);

const toNumberInRange = (value, min, max) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return undefined;
  }
  return Math.max(min, Math.min(max, numeric));
};

const sanitizeTrackedMetadata = (action, metadata = {}) => {
  const safe = metadata && typeof metadata === 'object' ? metadata : {};
  const allowedModes = new Set(['balanced', 'family', 'investment']);
  const allowedBudgetBands = new Set(['', 'under100', '100to200', 'above200']);
  const allowedStatuses = new Set(['Ready to Move', 'Under Construction', 'New Launch', 'Upcoming']);
  const allowedTypes = new Set(['apartment', 'villa', 'plot']);

  const output = {};

  if (
    action === 'chatbot.session.start' ||
    action === 'chatbot.preset.apply' ||
    action === 'chatbot.search.submit' ||
    action === 'chatbot.project.open'
  ) {
    const mode = sanitizeShortText(safe.mode, 20).toLowerCase();
    if (allowedModes.has(mode)) {
      output.mode = mode;
    }

    const budgetBand = sanitizeShortText(safe.budgetBand, 20).toLowerCase();
    if (allowedBudgetBands.has(budgetBand)) {
      output.budgetBand = budgetBand;
    }

    const searchQuery = sanitizeShortText(safe.searchQuery, 80);
    if (searchQuery) {
      output.searchQuery = searchQuery;
    }

    const area = sanitizeShortText(safe.area, 80);
    if (area) {
      output.area = area;
    }

    const type = sanitizeShortText(safe.type, 20).toLowerCase();
    if (allowedTypes.has(type)) {
      output.type = type;
    }

    const bhk = sanitizeShortText(safe.bhk, 10);
    if (bhk) {
      output.bhk = bhk;
    }

    const status = sanitizeShortText(safe.status, 30);
    if (allowedStatuses.has(status)) {
      output.status = status;
    }

    const resultCount = toNumberInRange(safe.resultCount, 0, 10000);
    if (resultCount !== undefined) {
      output.resultCount = resultCount;
    }

    const step = toNumberInRange(safe.step, 0, 10);
    if (step !== undefined) {
      output.step = step;
    }

    const presetName = sanitizeShortText(safe.presetName, 40);
    if (presetName) {
      output.presetName = presetName;
    }
  }

  if (action.startsWith('compare.') || action === 'filter.apply') {
    return safe;
  }

  return output;
};

const buildTrackedActivityPayload = async (action, reqBody = {}) => {
  const entityTypeRaw = sanitizeShortText(reqBody.entityType || 'unknown', 40);
  const entityIdRaw = sanitizeShortText(reqBody.entityId || '', 120);
  const entityNameRaw = sanitizeShortText(reqBody.entityName || '', 120);
  const metadata = sanitizeTrackedMetadata(action, reqBody.metadata);

  if (action === 'chatbot.session.start') {
    return {
      entityType: 'chatbot',
      entityId: '',
      entityName: 'Propz Property Assistant',
      details: 'Started chatbot session',
      metadata,
    };
  }

  if (action === 'chatbot.preset.apply') {
    return {
      entityType: 'chatbot',
      entityId: '',
      entityName: sanitizeShortText(metadata.presetName || 'Preset', 80),
      details: `Applied chatbot preset: ${sanitizeShortText(metadata.presetName || 'Preset', 80)}`,
      metadata,
    };
  }

  if (action === 'chatbot.search.submit') {
    const count = Number.isFinite(Number(metadata.resultCount)) ? Number(metadata.resultCount) : 0;
    return {
      entityType: 'chatbot',
      entityId: '',
      entityName: 'Propz Property Assistant',
      details: `Submitted chatbot search with ${count} matches`,
      metadata,
    };
  }

  if (action === 'chatbot.project.open') {
    let projectName = '';

    if (entityIdRaw) {
      const project = await Project.findById(entityIdRaw).select('name');
      if (project) {
        projectName = sanitizeShortText(project.name || '', 120);
      }
    }

    return {
      entityType: 'project',
      entityId: entityIdRaw,
      entityName: projectName || entityNameRaw,
      details: `Opened ${projectName || entityNameRaw || 'project'} from chatbot preview`,
      metadata,
    };
  }

  return {
    entityType: entityTypeRaw || 'unknown',
    entityId: entityIdRaw,
    entityName: entityNameRaw,
    details: sanitizeShortText(reqBody.details || '', 260),
    metadata,
  };
};

const register = async (req, res, next) => {
  try {
    if (isPasswordAuthDisabled()) {
      return res.status(403).json({
        message:
          'Email and password registration is disabled. Please sign in with your mobile number — we will verify it with OTP.',
      });
    }

    const { name, phone, email, password } = req.body;
    const errors = [];
    const normalizedName = String(name || '').trim();
    const normalizedPhone = String(phone || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedName) errors.push('Name is required');
    if (!normalizedPhone) errors.push('Phone is required');
    if (!normalizedEmail) errors.push('Email is required');
    if (!password || password.length < 6) errors.push('Password must be at least 6 characters');

    if (errors.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next({
        statusCode: 409,
        message: 'Email already exists',
        errors: [],
      });
    }

    const user = await User.create({
      name: normalizedName,
      phone: normalizedPhone,
      email: normalizedEmail,
      password,
      role: 'user',
    });

    return res.status(201).json({
      message: 'User registered successfully',
      token: createToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['Email and password are required'],
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return next({
        statusCode: 401,
        message: 'Invalid credentials',
        errors: [],
      });
    }

    if (isPasswordAuthDisabled() && user.role !== 'admin') {
      return res.status(403).json({
        message:
          'Sign in with your mobile number on the Propz app — OTP verification is required for customer accounts.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next({
        statusCode: 401,
        message: 'Invalid credentials',
        errors: [],
      });
    }

    return res.status(200).json({
      message: 'Login successful',
      token: createToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      user: sanitizeUser(req.user),
    });
  } catch (error) {
    return next(error);
  }
};

const getShortlist = async (req, res, next) => {
  try {
    return res.status(200).json({
      shortlist: normalizeShortlist(req.user.shortlist),
    });
  } catch (error) {
    return next(error);
  }
};

const updateShortlist = async (req, res, next) => {
  try {
    const previousShortlist = normalizeShortlist(req.user.shortlist);
    const shortlist = normalizeShortlist(req.body?.shortlist);

    req.user.shortlist = shortlist;
    await req.user.save();

    const previousSet = new Set(previousShortlist);
    const nextSet = new Set(shortlist);
    const added = shortlist.filter((id) => !previousSet.has(id));
    const removed = previousShortlist.filter((id) => !nextSet.has(id));

    const changedProjectIds = [...new Set([...added, ...removed])].filter(Boolean);
    const projectMap = new Map();

    if (changedProjectIds.length > 0) {
      const projects = await Project.find({ _id: { $in: changedProjectIds } }).select('_id name');
      projects.forEach((project) => {
        projectMap.set(String(project._id), project.name || String(project._id));
      });
    }

    for (const projectId of added) {
      const projectName = projectMap.get(projectId) || projectId;
      await logUserActivity({
        req,
        action: 'shortlist.add',
        entityType: 'project',
        entityId: projectId,
        entityName: projectName,
        details: `Shortlisted ${projectName}`,
        metadata: { shortlistCount: shortlist.length, projectId },
      });
    }

    for (const projectId of removed) {
      const projectName = projectMap.get(projectId) || projectId;
      await logUserActivity({
        req,
        action: 'shortlist.remove',
        entityType: 'project',
        entityId: projectId,
        entityName: projectName,
        details: `Removed ${projectName} from shortlist`,
        metadata: { shortlistCount: shortlist.length, projectId },
      });
    }

    return res.status(200).json({
      message: 'Shortlist updated successfully',
      shortlist,
    });
  } catch (error) {
    return next(error);
  }
};

const trackActivity = async (req, res, next) => {
  try {
    const action = String(req.body?.action || '').trim();

    if (!allowedTrackedActions.has(action)) {
      return next({
        statusCode: 400,
        message: 'Unsupported activity action',
        errors: [],
      });
    }

    const payload = await buildTrackedActivityPayload(action, req.body || {});

    await logUserActivity({
      req,
      action,
      entityType: payload.entityType,
      entityId: payload.entityId,
      entityName: payload.entityName,
      details: payload.details,
      metadata: payload.metadata,
    });

    return res.status(200).json({ message: 'Activity tracked' });
  } catch (error) {
    return next(error);
  }
};

const getSavedSearches = async (req, res, next) => {
  try {
    const savedSearches = normalizeSavedSearches(req.user.savedSearches || []);

    return res.status(200).json({
      savedSearches,
    });
  } catch (error) {
    return next(error);
  }
};

const updateSavedSearches = async (req, res, next) => {
  try {
    const savedSearches = normalizeSavedSearches(req.body?.savedSearches);

    req.user.savedSearches = savedSearches;
    await req.user.save();

    await logUserActivity({
      req,
      action: 'saved-search.update',
      entityType: 'user',
      entityId: req.user._id,
      entityName: req.user.name,
      details: `Updated saved searches (${savedSearches.length} total)`,
      metadata: { savedSearchCount: savedSearches.length },
    });

    return res.status(200).json({
      message: 'Saved searches updated successfully',
      savedSearches,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  getShortlist,
  updateShortlist,
  getSavedSearches,
  updateSavedSearches,
  trackActivity,
};