const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Developer = require('../models/Developer');
const Project = require('../models/Project');
const User = require('../models/User');
const { appendProjectSheet } = require('../utils/googleSheets');
const { setAuthCookie } = require('../lib/authCookie');
const {
  DEVELOPER_PROJECT_FIELDS,
  pickAllowedProjectFields,
} = require('../lib/projectWriteAllowlist');

const createDeveloperToken = (developer) =>
  jwt.sign(
    {
      id: developer._id,
      role: 'developer',
      username: developer.username,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const sanitizeDeveloper = (developer) => ({
  _id: developer._id,
  name: developer.name,
  username: developer.username,
  createdAt: developer.createdAt,
});

const sanitizeUserDeveloper = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username || '',
  createdAt: user.createdAt,
});

const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

const slugify = (value = '') =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const ensureUniqueSlug = async (baseValue, excludeId = null) => {
  const base = slugify(baseValue) || 'project';
  let candidate = base;
  let counter = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const q = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    // eslint-disable-next-line no-await-in-loop
    const exists = await Project.exists(q);
    if (!exists) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
};

const loginDeveloper = async (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      return next({ statusCode: 400, message: 'Username and password are required', errors: [] });
    }

    let developer = await User.findOne({ username, role: 'developer' }).select('+password');
    let source = 'user';
    if (!developer) {
      developer = await Developer.findOne({ username }).select('+password');
      source = 'developer';
    }
    if (!developer) {
      return next({ statusCode: 401, message: 'Invalid credentials', errors: [] });
    }

    const ok = await developer.comparePassword(password);
    if (!ok) {
      return next({ statusCode: 401, message: 'Invalid credentials', errors: [] });
    }

    const jwt = createDeveloperToken(developer);
    setAuthCookie(res, jwt);
    return res.status(200).json({
      message: 'Developer login successful',
      developer: source === 'user' ? sanitizeUserDeveloper(developer) : sanitizeDeveloper(developer),
    });
  } catch (error) {
    return next(error);
  }
};

const createDeveloper = async (req, res, next) => {
  try {
    const { parseDeveloperCreateBody } = require('../utils/adminRequestValidation');
    const parsed = parseDeveloperCreateBody(req.body);
    if (!parsed.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: parsed.errors });
    }

    const { name, username, password } = parsed.value;

    const existsInUsers = await User.findOne({ username });
    const existsInDevelopers = await Developer.findOne({ username });
    if (existsInUsers || existsInDevelopers) {
      return next({ statusCode: 409, message: 'Username already exists', errors: [] });
    }

    const syntheticEmail = `${username}@developer.propz.local`;
    const syntheticPhone = `9${String(Date.now()).slice(-9)}`;
    const userDeveloper = await User.create({
      name,
      username,
      password,
      role: 'developer',
      email: syntheticEmail,
      phone: syntheticPhone,
    });

    // Keep the standalone `developers` collection in sync for existing dashboards/tools.
    await Developer.findOneAndUpdate(
      { username },
      { $set: { name, username, password } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    return res.status(201).json({ message: 'Developer created', data: sanitizeUserDeveloper(userDeveloper) });
  } catch (error) {
    return next(error);
  }
};

const deleteDeveloper = async (req, res, next) => {
  try {
    const { isValidMongoId } = require('../utils/authInputValidation');
    const rawId = String(req.params?.id || '').trim();
    if (!isValidMongoId(rawId)) {
      return next({ statusCode: 400, message: 'Validation failed', errors: ['Invalid developer id'] });
    }

    let deleted = null;

    deleted = await User.findOneAndDelete({ _id: rawId, role: 'developer' });
    if (!deleted) {
      deleted = await Developer.findByIdAndDelete(rawId);
      if (deleted) {
        await User.deleteOne({ username: deleted.username, role: 'developer' });
      }
    } else {
      await Developer.deleteOne({ username: deleted.username });
    }

    if (!deleted) {
      return next({ statusCode: 404, message: 'Developer not found', errors: [] });
    }

    return res.status(200).json({ message: 'Developer deleted' });
  } catch (error) {
    return next(error);
  }
};

const listDevelopers = async (_req, res, next) => {
  try {
    const [userDevelopers, standaloneDevelopers] = await Promise.all([
      User.find({ role: 'developer' }).sort({ createdAt: -1 }),
      Developer.find().sort({ createdAt: -1 }),
    ]);

    const merged = [];
    const seen = new Set();

    userDevelopers.forEach((item) => {
      const key = String(item.username || '').toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      merged.push(sanitizeUserDeveloper(item));
    });

    standaloneDevelopers.forEach((item) => {
      const key = String(item.username || '').toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      merged.push(sanitizeDeveloper(item));
    });

    return res.status(200).json({ data: merged });
  } catch (error) {
    return next(error);
  }
};

/**
 * Admin helper: group projects by developer/builder display name
 * (no portal accounts — name cleanup only).
 */
const listDeveloperNameGroups = async (req, res, next) => {
  try {
    const q = String(req.query?.search || '').trim().toLowerCase();
    const projects = await Project.find({})
      .select('name developer builder slug approvalStatus isPublished')
      .sort({ name: 1 })
      .lean();

    const groups = new Map();

    for (const project of projects) {
      const raw = String(project.developer || project.builder || '').trim();
      if (!raw) continue;
      const key = raw.toLowerCase();
      if (!groups.has(key)) {
        groups.set(key, {
          name: raw,
          projectCount: 0,
          projects: [],
        });
      }
      const group = groups.get(key);
      group.projectCount += 1;
      if (group.projects.length < 40) {
        group.projects.push({
          _id: String(project._id),
          name: project.name || '',
          slug: project.slug || '',
          approvalStatus: project.approvalStatus || 'approved',
          isPublished: project.isPublished !== false,
        });
      }
    }

    let data = Array.from(groups.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    );

    if (q) {
      data = data.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.projects.some((p) => String(p.name || '').toLowerCase().includes(q))
      );
    }

    return res.status(200).json({ data, totalNames: data.length });
  } catch (error) {
    return next(error);
  }
};

/** Bulk-correct developer/builder string across all matching projects. */
const renameDeveloperName = async (req, res, next) => {
  try {
    const from = String(req.body?.from || '').trim();
    const to = String(req.body?.to || '').trim();

    if (!from) {
      return next({ statusCode: 400, message: 'Current developer name is required', errors: [] });
    }
    if (!to) {
      return next({ statusCode: 400, message: 'Corrected developer name is required', errors: [] });
    }
    if (from === to) {
      return next({ statusCode: 400, message: 'New name is the same as the current name', errors: [] });
    }

    const [devResult, builderResult] = await Promise.all([
      Project.updateMany({ developer: from }, { $set: { developer: to } }),
      Project.updateMany({ builder: from }, { $set: { builder: to } }),
    ]);

    const matched =
      Math.max(devResult.matchedCount || 0, builderResult.matchedCount || 0) ||
      Math.max(devResult.n || 0, builderResult.n || 0);
    const modified =
      (devResult.modifiedCount || 0) +
      (builderResult.modifiedCount || 0) ||
      (devResult.nModified || 0) + (builderResult.nModified || 0);

    return res.status(200).json({
      message: `Updated developer name to "${to}"`,
      data: {
        from,
        to,
        matchedProjects: matched,
        fieldsUpdated: modified,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const buildDeveloperProjectPayload = async (body, { developerId, isCreate, existingProjectId = null }) => {
  // Explicit allowlist — never spread req.body (blocks approval/publish/ownership injection).
  const payload = pickAllowedProjectFields(body || {}, DEVELOPER_PROJECT_FIELDS);

  payload.name = String(payload.name || payload.title || '').trim();
  payload.title = payload.name;
  payload.builder = String(payload.builder || payload.developer || '').trim() || 'Developer Listing';
  payload.developer = payload.builder;
  payload.location = String(payload.location || '').trim();
  payload.priceRange = String(payload.priceRange || payload.price || '').trim();
  payload.price = payload.priceRange;
  payload.description = String(payload.description || '').trim();
  if (payload.publicDisplayName !== undefined) {
    payload.publicDisplayName = String(payload.publicDisplayName || '').trim();
  }
  if (payload.detailSections !== undefined && payload.detailSections && typeof payload.detailSections === 'object') {
    payload.detailSections = payload.detailSections;
  } else {
    delete payload.detailSections;
  }
  if (payload.brochureUrl !== undefined) {
    payload.brochureUrl = String(payload.brochureUrl || '').trim();
  }
  if (payload.costSheetUrl !== undefined) {
    payload.costSheetUrl = String(payload.costSheetUrl || '').trim();
  }
  payload.amenities = toArray(payload.amenities);
  payload.images = toArray(payload.images && payload.images.length ? payload.images : payload.gallery);
  payload.gallery = toArray(payload.gallery);
  payload.galleryAlts = toArray(payload.galleryAlts);
  payload.seoKeywords = toArray(payload.seoKeywords);
  if (payload.submittedByName !== undefined) {
    payload.submittedByName = String(payload.submittedByName || '').trim();
  }

  // Server-owned workflow fields — developers cannot set these via the body.
  payload.createdBy = 'developer';
  payload.developerId = developerId;
  payload.approvalStatus = 'draft';
  payload.isPublished = false;

  if (!payload.name || !payload.location || !payload.priceRange) {
    const errors = [];
    if (!payload.name) errors.push('Project title is required');
    if (!payload.location) errors.push('Location is required');
    if (!payload.priceRange) errors.push('Price is required');
    const err = new Error('Validation failed');
    err.statusCode = 400;
    err.errors = errors;
    throw err;
  }

  if (isCreate || payload.slug) {
    payload.slug = await ensureUniqueSlug(payload.slug || payload.name, existingProjectId);
  }

  return payload;
};

const getDeveloperProjects = async (req, res, next) => {
  try {
    const workflowStatus = String(req.query.status || '').trim().toLowerCase();
    const filter = { developerId: req.developer._id };
    if (['draft', 'approved', 'rejected'].includes(workflowStatus)) {
      filter.approvalStatus = workflowStatus;
    }

    const projects = await Project.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ data: projects });
  } catch (error) {
    return next(error);
  }
};

const createDeveloperProject = async (req, res, next) => {
  try {
    const payload = await buildDeveloperProjectPayload(req.body || {}, {
      developerId: req.developer._id,
      isCreate: true,
    });
    const project = await Project.create(payload);
    void appendProjectSheet(project.toObject ? project.toObject() : project).catch((err) => {
      const message = err && err.message ? err.message : String(err);
      console.error('[Google Sheets] Failed to append project row (developer create):', message);
    });
    return res.status(201).json({ message: 'Project saved as draft', data: project });
  } catch (error) {
    if (error.statusCode) {
      return next({ statusCode: error.statusCode, message: error.message, errors: error.errors || [] });
    }
    return next(error);
  }
};

const updateDeveloperProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next({ statusCode: 400, message: 'Invalid project id', errors: [] });
    }

    const project = await Project.findOne({ _id: id, developerId: req.developer._id });
    if (!project) {
      return next({ statusCode: 404, message: 'Project not found', errors: [] });
    }

    if (project.approvalStatus !== 'draft') {
      return next({ statusCode: 403, message: 'Only draft projects can be edited', errors: [] });
    }

    const payload = await buildDeveloperProjectPayload(req.body || {}, {
      developerId: req.developer._id,
      isCreate: false,
      existingProjectId: project._id,
    });

    Object.assign(project, payload);
    await project.save();
    return res.status(200).json({ message: 'Draft project updated', data: project });
  } catch (error) {
    if (error.statusCode) {
      return next({ statusCode: error.statusCode, message: error.message, errors: error.errors || [] });
    }
    return next(error);
  }
};

const extractWithPdf = async (fileBuffer) => {
  let pdfParse;
  try {
    // Lazy-load so missing dependency does not crash server startup.
    // eslint-disable-next-line global-require
    pdfParse = require('pdf-parse');
  } catch (_error) {
    const err = new Error('PDF extraction dependency is not installed on this server');
    err.statusCode = 503;
    throw err;
  }
  const parsed = await pdfParse(fileBuffer);
  return parsed.text || '';
};

const extractWithImageOcr = async (fileBuffer) => {
  let createWorker;
  try {
    // Lazy-load so OCR dependency issues do not crash all API routes.
    // eslint-disable-next-line global-require
    ({ createWorker } = require('tesseract.js'));
  } catch (_error) {
    const err = new Error('OCR extraction dependency is not installed on this server');
    err.statusCode = 503;
    throw err;
  }
  const worker = await createWorker('eng');
  try {
    const { data } = await worker.recognize(fileBuffer);
    return data?.text || '';
  } finally {
    await worker.terminate();
  }
};

const pickFirst = (text, patterns) => {
  for (const regex of patterns) {
    const match = text.match(regex);
    if (match && match[1]) return match[1].trim();
  }
  return '';
};

const extractBrochure = async (req, res, next) => {
  try {
    if (!req.file) {
      return next({ statusCode: 400, message: 'Brochure file is required', errors: [] });
    }

    const { validateMulterFile, BROCHURE_KINDS } = require('../utils/fileContentValidation');
    validateMulterFile(req.file, {
      allowedKinds: BROCHURE_KINDS,
      coerceMimeFromExtension: true,
    });

    const isPdf = req.file.mimetype === 'application/pdf';
    const text = isPdf
      ? await extractWithPdf(req.file.buffer)
      : await extractWithImageOcr(req.file.buffer);

    const normalized = String(text || '').replace(/\s+/g, ' ').trim();
    const amenitiesText = pickFirst(normalized, [/amenities\s*[:\-]\s*([^.]{0,500})/i]);

    const data = {
      projectName: pickFirst(normalized, [
        /project\s*name\s*[:\-]\s*([^.]{2,120})/i,
        /name\s*[:\-]\s*([^.]{2,120})/i,
      ]),
      location: pickFirst(normalized, [/location\s*[:\-]\s*([^.]{2,160})/i]),
      price: pickFirst(normalized, [/price\s*[:\-]\s*([^.]{2,160})/i, /(₹\s?[\d.,]+\s*(?:cr|crore|l|lakhs?)?)/i]),
      amenities: amenitiesText
        ? amenitiesText.split(',').map((item) => item.trim()).filter(Boolean)
        : [],
      description: pickFirst(normalized, [/description\s*[:\-]\s*([^.]{20,500})/i]),
    };

    return res.status(200).json({
      message: 'Brochure extracted',
      data,
      rawText: normalized.slice(0, 5000),
    });
  } catch (error) {
    if (error && error.statusCode) {
      return next({ statusCode: error.statusCode, message: error.message, errors: [] });
    }
    return next(error);
  }
};

module.exports = {
  loginDeveloper,
  createDeveloper,
  deleteDeveloper,
  listDevelopers,
  listDeveloperNameGroups,
  renameDeveloperName,
  getDeveloperProjects,
  createDeveloperProject,
  updateDeveloperProject,
  extractBrochure,
  // Exported for security unit tests (allowlist / self-approval).
  buildDeveloperProjectPayload,
};
