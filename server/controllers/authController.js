const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Project = require('../models/Project');
const UserActivity = require('../models/UserActivity');
const ActiveSession = require('../models/ActiveSession');
const { logUserActivity, getClientIp, sanitizeSessionId } = require('../utils/activityLogger');
const { isPasswordAuthDisabled } = require('../config/env');
const { setAuthCookie, clearAuthCookie } = require('../lib/authCookie');
const {
  createBackupCodes,
  generateSetupSecret,
  normalizeBackupCode,
  normalizeOtpCode,
  verifyTotp,
} = require('../lib/adminMfa');

const isSyntheticPlaceholderEmail = (e) =>
  typeof e === 'string' && /^\d{10}@(otp|sms)\.propz\.local$/i.test(e.trim());

const createToken = (user, options = {}) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
      username: user.username || '',
      mfaVerified: options.mfaVerified !== undefined ? Boolean(options.mfaVerified) : user.role !== 'admin',
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const createAdminMfaTicket = (user) =>
  jwt.sign(
    {
      purpose: 'admin-mfa',
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: '10m' },
  );

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username || '',
  phone: user.phone,
  email: isSyntheticPlaceholderEmail(user.email) ? '' : (user.email || ''),
  role: user.role,
  adminMfaEnabled: Boolean(user.adminMfaEnabled),
  createdAt: user.createdAt,
});

const normalizeShortlist = (shortlist) => {
  if (!Array.isArray(shortlist)) {
    return [];
  }

  const { isValidMongoId } = require('../utils/authInputValidation');
  return [
    ...new Set(
      shortlist
        .map((item) => String(item || '').trim())
        .filter((id) => id && isValidMongoId(id)),
    ),
  ].slice(0, 50);
};

const normalizeSavedSearches = (savedSearches) => {
  const { parseSavedSearchesBody } = require('../utils/adminRequestValidation');
  if (!Array.isArray(savedSearches)) {
    return [];
  }
  const parsed = parseSavedSearchesBody({ savedSearches });
  if (!parsed.ok) return [];
  return parsed.value.savedSearches;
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

const linkAnonymousActivitiesToUser = async (req, user) => {
  const userId = user?._id ? String(user._id) : '';
  if (!userId) return;

  const ipAddress = getClientIp(req);
  const sessionId = sanitizeSessionId(req?.body?.sessionId || req?.headers?.['x-activity-session-id']);
  if (!ipAddress && !sessionId) return;

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const query = {
    user: null,
    action: { $in: Array.from(allowedTrackedActions) },
    createdAt: { $gte: since },
    $or: [],
  };
  if (sessionId) query.$or.push({ sessionId });
  if (ipAddress) query.$or.push({ ipAddress });
  if (!query.$or.length) return;

  await UserActivity.updateMany(query, {
    $set: {
      user: userId,
      userName: user.name || user.username || 'User',
      isAuthenticated: true,
    },
    $unset: { matchedCandidate: 1 },
  });
};

const sanitizeShortText = (value, maxLength = 120) => String(value || '').trim().slice(0, maxLength);
const GENERIC_LOGIN_ERROR = 'Invalid username/phone/email or password';
const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj || {}, key);
const collectUnknownKeys = (input, allowedKeys = []) =>
  Object.keys(input || {}).filter((key) => !allowedKeys.includes(key));
const { parseLoginBody } = require('../utils/authInputValidation');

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
    // Never return the raw client metadata object (Mongo operators / oversized payloads).
    const compareMeta = {};
    const projectId = sanitizeShortText(safe.projectId || safe.id || '', 120);
    if (projectId) compareMeta.projectId = projectId;
    const projectName = sanitizeShortText(safe.projectName || safe.name || '', 120);
    if (projectName) compareMeta.projectName = projectName;
    const filterKeys = ['type', 'status', 'area', 'bhk', 'possession', 'searchQuery', 'priceMin', 'priceMax'];
    for (const key of filterKeys) {
      if (safe[key] === undefined || safe[key] === null) continue;
      if (typeof safe[key] === 'number' && Number.isFinite(safe[key])) {
        compareMeta[key] = safe[key];
      } else {
        const text = sanitizeShortText(safe[key], 80);
        if (text) compareMeta[key] = text;
      }
    }
    const count = toNumberInRange(safe.count ?? safe.resultCount, 0, 10000);
    if (count !== undefined) compareMeta.count = count;
    return compareMeta;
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
      entityName: 'Propz Realty Assistant',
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
      entityName: 'Propz Realty Assistant',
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

/** Public sign-up uses Firebase SMS OTP + /api/otp/verify-firebase only (no email required). */
const register = async (req, res) => {
  return res.status(403).json({
    message:
      'Use the Sign up flow on the app: enter your mobile number and we will send an OTP to verify it.',
  });
};

const login = async (req, res, next) => {
  try {
    const parsed = parseLoginBody(req.body);
    if (!parsed.ok) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: parsed.errors,
      });
    }

    const { phone, email, password, username } = parsed.value;

    let user;

    // Explicit username (preferred for password users)
    if (username) {
      user = await User.findOne({ username }).select('+password');
      if (!user) {
        return next({
          statusCode: 401,
          message: GENERIC_LOGIN_ERROR,
          errors: [],
        });
      }
    } else if (phone) {
      user = await User.findOne({ phone }).select('+password');
      if (!user) {
        return next({
          statusCode: 401,
          message: GENERIC_LOGIN_ERROR,
          errors: [],
        });
      }
    } else if (email) {
      user = await User.findOne({ email }).select('+password');
      if (!user) {
        return next({ statusCode: 401, message: GENERIC_LOGIN_ERROR, errors: [] });
      }
    } else {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['Username, phone number, or email is required'],
      });
    }

    if (isPasswordAuthDisabled() && user.role !== 'admin') {
      return res.status(403).json({ message: 'Password login is disabled. Please contact support.' });
    }

    if (typeof user.isLoginLocked === 'function' && user.isLoginLocked()) {
      // Generic throttle response — do not confirm that the account exists or is locked.
      return next({
        statusCode: 429,
        message: 'Too many requests. Please try again later.',
        errors: [],
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      if (typeof user.registerFailedLoginAttempt === 'function') {
        await user.registerFailedLoginAttempt();
      }
      return next({ statusCode: 401, message: GENERIC_LOGIN_ERROR, errors: [] });
    }

    if (typeof user.clearLoginLockState === 'function') {
      await user.clearLoginLockState();
    }

    await linkAnonymousActivitiesToUser(req, user);

    await logUserActivity({
      req,
      action: 'auth.login',
      entityType: 'user',
      entityId: String(user._id),
      entityName: user.name || user.username || String(user._id),
      details: 'User logged in',
      metadata: { role: user.role },
    });

    if (user.role === 'admin' && user.adminMfaEnabled) {
      return res.status(200).json({
        message: 'MFA verification required',
        mfaRequired: true,
        mfaTicket: createAdminMfaTicket(user),
        user: sanitizeUser(user),
      });
    }

    const jwt = createToken(user, { mfaVerified: true });
    setAuthCookie(res, jwt);
    return res.status(200).json({
      message: 'Login successful',
      mfaRequired: false,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

const logout = async (_req, res, next) => {
  try {
    clearAuthCookie(res);
    return res.status(200).json({ message: 'Logged out' });
  } catch (error) {
    return next(error);
  }
};

const getAdminMfaStatus = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return next({ statusCode: 403, message: 'Admin access required', errors: [] });
    }
    return res.status(200).json({
      enabled: Boolean(req.user.adminMfaEnabled),
      backupCodesRemaining: Array.isArray(req.user.adminMfaBackupCodes) ? req.user.adminMfaBackupCodes.length : 0,
    });
  } catch (error) {
    return next(error);
  }
};

const beginAdminMfaSetup = async (req, res, next) => {
  try {
    const unknownKeys = collectUnknownKeys(req.body, []);
    if (unknownKeys.length) {
      return next({ statusCode: 400, message: 'Validation failed', errors: ['No payload expected for this endpoint'] });
    }
    if (!req.user || req.user.role !== 'admin') {
      return next({ statusCode: 403, message: 'Admin access required', errors: [] });
    }

    const freshUser = await User.findById(req.user._id).select('+adminMfaSecret +adminMfaTempSecret +adminMfaTempExpiresAt +adminMfaBackupCodes');
    if (!freshUser) return next({ statusCode: 404, message: 'Admin user not found', errors: [] });

    const generated = generateSetupSecret(freshUser.email || freshUser.username || String(freshUser._id));
    freshUser.adminMfaTempSecret = generated.base32;
    freshUser.adminMfaTempExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await freshUser.save();

    return res.status(200).json({
      message: 'MFA setup initiated',
      secret: generated.base32,
      otpauthUrl: generated.otpauth_url,
      expiresAt: freshUser.adminMfaTempExpiresAt,
    });
  } catch (error) {
    return next(error);
  }
};

const confirmAdminMfaSetup = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return next({ statusCode: 403, message: 'Admin access required', errors: [] });
    }

    const otpCode = normalizeOtpCode(req.body?.code);
    const unknownKeys = collectUnknownKeys(req.body, ['code']);
    if (unknownKeys.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: [`Unsupported fields: ${unknownKeys.join(', ')}`],
      });
    }
    if (!otpCode || otpCode.length !== 6) {
      return next({ statusCode: 400, message: 'Enter a valid 6-digit MFA code', errors: [] });
    }

    const freshUser = await User.findById(req.user._id).select('+adminMfaSecret +adminMfaTempSecret +adminMfaTempExpiresAt +adminMfaBackupCodes');
    if (!freshUser) return next({ statusCode: 404, message: 'Admin user not found', errors: [] });
    if (!freshUser.isAdminMfaTempValid()) {
      return next({ statusCode: 400, message: 'MFA setup expired. Please restart setup.', errors: [] });
    }

    const ok = verifyTotp(freshUser.adminMfaTempSecret, otpCode);
    if (!ok) {
      return next({ statusCode: 401, message: 'Invalid MFA code', errors: [] });
    }

    const backupCodes = createBackupCodes(8);
    freshUser.adminMfaEnabled = true;
    freshUser.adminMfaSecret = freshUser.adminMfaTempSecret;
    freshUser.adminMfaTempSecret = '';
    freshUser.adminMfaTempExpiresAt = null;
    freshUser.setAdminBackupCodes(backupCodes);
    await freshUser.save();

    return res.status(200).json({
      message: 'MFA enabled successfully',
      backupCodes,
    });
  } catch (error) {
    return next(error);
  }
};

const disableAdminMfa = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return next({ statusCode: 403, message: 'Admin access required', errors: [] });
    }

    const unknownKeys = collectUnknownKeys(req.body, ['code', 'backupCode']);
    if (unknownKeys.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: [`Unsupported fields: ${unknownKeys.join(', ')}`],
      });
    }
    const code = normalizeOtpCode(req.body?.code);
    const backupCode = normalizeBackupCode(req.body?.backupCode);
    if (!code && !backupCode) {
      return next({ statusCode: 400, message: 'MFA code or backup code is required', errors: [] });
    }

    const freshUser = await User.findById(req.user._id).select('+adminMfaSecret +adminMfaTempSecret +adminMfaTempExpiresAt +adminMfaBackupCodes');
    if (!freshUser) return next({ statusCode: 404, message: 'Admin user not found', errors: [] });

    if (!freshUser.adminMfaEnabled || !freshUser.adminMfaSecret) {
      return res.status(200).json({ message: 'MFA already disabled' });
    }

    let verified = false;
    if (code && verifyTotp(freshUser.adminMfaSecret, code)) {
      verified = true;
    } else if (backupCode && freshUser.consumeAdminBackupCode(backupCode)) {
      verified = true;
    }

    if (!verified) {
      return next({ statusCode: 401, message: 'Invalid MFA code', errors: [] });
    }

    freshUser.adminMfaEnabled = false;
    freshUser.adminMfaSecret = '';
    freshUser.adminMfaTempSecret = '';
    freshUser.adminMfaTempExpiresAt = null;
    freshUser.adminMfaBackupCodes = [];
    await freshUser.save();

    return res.status(200).json({ message: 'MFA disabled successfully' });
  } catch (error) {
    return next(error);
  }
};

const verifyAdminMfaLogin = async (req, res, next) => {
  try {
    const unknownKeys = collectUnknownKeys(req.body, ['mfaTicket', 'code', 'backupCode']);
    if (unknownKeys.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: [`Unsupported fields: ${unknownKeys.join(', ')}`],
      });
    }
    const mfaTicket = String(req.body?.mfaTicket || '').trim();
    const code = normalizeOtpCode(req.body?.code);
    const backupCode = normalizeBackupCode(req.body?.backupCode);

    if (!mfaTicket) {
      return next({ statusCode: 400, message: 'MFA ticket is required', errors: [] });
    }
    if (!code && !backupCode) {
      return next({ statusCode: 400, message: 'MFA code or backup code is required', errors: [] });
    }

    let decoded;
    try {
      decoded = jwt.verify(mfaTicket, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch (_err) {
      return next({ statusCode: 401, message: 'MFA session expired. Please login again.', errors: [] });
    }

    if (!decoded || decoded.purpose !== 'admin-mfa' || decoded.role !== 'admin' || !decoded.id) {
      return next({ statusCode: 401, message: 'Invalid MFA ticket', errors: [] });
    }

    const user = await User.findById(decoded.id).select('+adminMfaSecret +adminMfaBackupCodes');
    if (!user || user.role !== 'admin') {
      return next({ statusCode: 401, message: 'Admin account not found', errors: [] });
    }
    if (!user.adminMfaEnabled || !user.adminMfaSecret) {
      return next({ statusCode: 400, message: 'MFA is not enabled for this account', errors: [] });
    }

    let verified = false;
    if (code && verifyTotp(user.adminMfaSecret, code)) {
      verified = true;
    } else if (backupCode && user.consumeAdminBackupCode(backupCode)) {
      verified = true;
      await user.save();
    }

    if (!verified) {
      return next({ statusCode: 401, message: 'Invalid MFA code', errors: [] });
    }

    const sessionJwt = createToken(user, { mfaVerified: true });
    setAuthCookie(res, sessionJwt);
    return res.status(200).json({
      message: 'Login successful',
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
      session: {
        mfaVerified: req.auth?.mfaVerified === true,
      },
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
    const { parseShortlistBody } = require('../utils/adminRequestValidation');
    const parsed = parseShortlistBody(req.body);
    if (!parsed.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: parsed.errors });
    }

    const previousShortlist = normalizeShortlist(req.user.shortlist);
    const shortlist = parsed.value.shortlist;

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

const trackPublicActivity = async (req, res, next) => {
  try {
    const { parsePublicActivityBody } = require('../utils/requestValidation');
    const parsed = parsePublicActivityBody(req.body);
    if (!parsed.ok) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: parsed.errors,
      });
    }

    const { action, sessionId, entityType, entityId, entityName, details, metadata } = parsed.value;

    // Use validated fields only; ignore client timestamps.
    const payload = await buildTrackedActivityPayload(action, {
      entityType,
      entityId,
      entityName,
      details,
      metadata,
    });

    await logUserActivity({
      req,
      action,
      entityType: payload.entityType,
      entityId: payload.entityId,
      entityName: payload.entityName,
      details: payload.details,
      metadata: payload.metadata,
      actor: {
        id: null,
        name: 'Guest',
        sessionId,
      },
    });
    return res.status(200).json({ message: 'Activity tracked' });
  } catch (error) {
    return next(error);
  }
};

const trackHeartbeat = async (req, res, next) => {
  try {
    const sessionId = sanitizeSessionId(req.body?.sessionId || req.headers?.['x-activity-session-id']);
    if (!sessionId) {
      return next({
        statusCode: 400,
        message: 'sessionId is required',
        errors: [],
      });
    }

    const currentPath = sanitizeShortText(req.body?.path || '/', 200) || '/';
    const userAgent = sanitizeShortText(req.headers['user-agent'] || '', 300);
    const userId = req.user?._id ? String(req.user._id) : null;
    const role = req.user?.role ? String(req.user.role) : 'guest';
    const userName = req.user?.name ? String(req.user.name) : 'Guest';

    await ActiveSession.findOneAndUpdate(
      { sessionId },
      {
        $set: {
          sessionId,
          user: userId,
          userName,
          role,
          currentPath,
          ipAddress: getClientIp(req),
          userAgent,
          isAuthenticated: Boolean(userId),
          lastSeenAt: new Date(),
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    return res.status(200).json({ message: 'Heartbeat tracked' });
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
    const { parseSavedSearchesBody } = require('../utils/adminRequestValidation');
    const parsed = parseSavedSearchesBody(req.body);
    if (!parsed.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: parsed.errors });
    }

    const savedSearches = parsed.value.savedSearches;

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
  logout,
  verifyAdminMfaLogin,
  getAdminMfaStatus,
  beginAdminMfaSetup,
  confirmAdminMfaSetup,
  disableAdminMfa,
  getMe,
  getShortlist,
  updateShortlist,
  getSavedSearches,
  updateSavedSearches,
  trackActivity,
  trackPublicActivity,
  trackHeartbeat,
};