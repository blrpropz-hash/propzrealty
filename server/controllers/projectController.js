const mongoose = require('mongoose');
const Project = require('../models/Project');
const Developer = require('../models/Developer');
const User = require('../models/User');
const { appendProjectSheet } = require('../utils/googleSheets');
const { formatMetaTitle } = require('../lib/formatMetaTitle');
const { normalizePageLayout, normalizeMasterPlan } = require('../lib/cms/pageLayout');
const { resolveProjectPage } = require('../lib/cms/resolveProjectPage');
const { countH1Blocks } = require('../lib/cms/contentBlockSchema');
const { saveRevision, listRevisions } = require('../lib/cms/revisions');
const {
  normalizeLabelValueList,
  normalizeNearbyPlaces,
  parseOptionalCoordinate,
  toBool,
  computeProjectCompleteness,
} = require('../lib/projectCms');
const {
  ADMIN_PROJECT_FIELDS,
  pickAllowedProjectFields,
} = require('../lib/projectWriteAllowlist');

const parsePagination = (query, { defaultLimit = 20, maxLimit = 100 } = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const requestedLimit = parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(Math.max(requestedLimit, 1), maxLimit);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

const makeSlug = (value = '') =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const ensureUniqueSlug = async (baseSlug, { excludeId } = {}) => {
  const normalizedBase = makeSlug(baseSlug) || 'project';
  let candidate = normalizedBase;
  let counter = 2;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = excludeId
      ? { slug: candidate, _id: { $ne: excludeId } }
      : { slug: candidate };

    // eslint-disable-next-line no-await-in-loop
    const exists = await Project.exists(query);
    if (!exists) return candidate;

    candidate = `${normalizedBase}-${counter}`;
    counter += 1;
  }
};

const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

const normalizeFaqs = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      question: String(item?.question || '').trim(),
      answer: String(item?.answer || '').trim(),
    }))
    .filter((item) => item.question && item.answer)
    .slice(0, 20);
};

const normalizeHighlightItems = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      label: String(item?.label || '').trim(),
      value: String(item?.value || '').trim(),
    }))
    .filter((item) => item.label && item.value)
    .slice(0, 6);
};

const normalizeDetailSections = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const allowedKeys = new Set([
    'about',
    'unitConfiguration',
    'gallery',
    'amenities',
    'location',
    'faq',
    'videos',
    'virtualTour',
    'expertOpinion',
    'similarProjects',
    'developer',
    'whyChoose',
  ]);
  const out = {};
  for (const [key, section] of Object.entries(value)) {
    if (!allowedKeys.has(key) || !section || typeof section !== 'object') continue;
    const copy = {};
    for (const field of ['title', 'lead', 'intro', 'body', 'eyebrow']) {
      if (section[field] !== undefined && section[field] !== null) {
        copy[field] = String(section[field]);
      }
    }
    if (Object.keys(copy).length) out[key] = copy;
  }
  return out;
};

/** Strip disallowed keys and normalise admin-editable page copy before Mongo writes. */
const sanitizeProjectWritePayload = (raw = {}) => {
  // Explicit allowlist — never spread full req.body into Mongo $set.
  const payload = pickAllowedProjectFields(raw, ADMIN_PROJECT_FIELDS);

  if (payload.publicDisplayName !== undefined) {
    payload.publicDisplayName = String(payload.publicDisplayName || '').trim();
  }

  if (payload.heroTitle !== undefined) {
    payload.heroTitle = String(payload.heroTitle || '').trim().slice(0, 500);
  }

  if (payload.seoTitle !== undefined) {
    const trimmed = String(payload.seoTitle || '').trim();
    payload.seoTitle = trimmed ? formatMetaTitle(trimmed) : '';
  }

  if (payload.seoDescription !== undefined) {
    payload.seoDescription = String(payload.seoDescription || '').trim().slice(0, 320);
  }

  if (payload.canonicalUrl !== undefined) {
    payload.canonicalUrl = String(payload.canonicalUrl || '').trim().slice(0, 500);
  }

  if (payload.ogImage !== undefined) {
    payload.ogImage = String(payload.ogImage || '').trim().slice(0, 500);
  }

  if (payload.schemaMarkup !== undefined) {
    payload.schemaMarkup = String(payload.schemaMarkup || '').trim().slice(0, 20000);
  }

  if (payload.detailSections !== undefined) {
    payload.detailSections = normalizeDetailSections(payload.detailSections);
  }

  if (payload.pageLayout !== undefined) {
    payload.pageLayout = normalizePageLayout(payload.pageLayout);
  }

  if (payload.masterPlan !== undefined) {
    payload.masterPlan = normalizeMasterPlan(payload.masterPlan);
  }

  if (payload.highlightItems !== undefined) {
    payload.highlightItems = normalizeHighlightItems(payload.highlightItems);
  }

  if (payload.specifications !== undefined) {
    payload.specifications = normalizeLabelValueList(payload.specifications);
  }

  if (payload.connectivity !== undefined) {
    payload.connectivity = normalizeLabelValueList(payload.connectivity);
  }

  if (payload.nearbyPlaces !== undefined) {
    payload.nearbyPlaces = normalizeNearbyPlaces(payload.nearbyPlaces);
  }

  if (payload.latitude !== undefined) {
    payload.latitude = parseOptionalCoordinate(payload.latitude);
  }

  if (payload.longitude !== undefined) {
    payload.longitude = parseOptionalCoordinate(payload.longitude);
  }

  if (payload.approvalStatus !== undefined) {
    const status = String(payload.approvalStatus || '').trim().toLowerCase();
    payload.approvalStatus = ['draft', 'approved', 'rejected'].includes(status) ? status : 'draft';
  }

  if (payload.approvalRemarks !== undefined) {
    payload.approvalRemarks = String(payload.approvalRemarks || '').trim().slice(0, 300);
  }

  if (payload.createdBy !== undefined) {
    const by = String(payload.createdBy || '').trim().toLowerCase();
    payload.createdBy = ['admin', 'developer', 'system'].includes(by) ? by : 'admin';
  }

  ['isFeatured', 'isTrending', 'isLuxury', 'isReadyToMove', 'isNewLaunch', 'isPublished'].forEach((key) => {
    if (payload[key] !== undefined) {
      payload[key] = toBool(payload[key], false);
    }
  });

  return payload;
};

const parseIdList = (raw, { max = 200, requireNonEmpty = true } = {}) => {
  const { parseBulkIdList } = require('../utils/adminRequestValidation');
  const parsed = parseBulkIdList(raw, { max, requireNonEmpty });
  if (!parsed.ok) {
    const err = new Error(parsed.errors[0] || 'Invalid id list');
    err.statusCode = 400;
    err.errors = parsed.errors;
    throw err;
  }
  return parsed.ids;
};

const cloneableFieldsFromDoc = (doc) => {
  const raw = doc?.toObject ? doc.toObject({ versionKey: false }) : { ...(doc || {}) };
  const omit = new Set([
    '_id',
    'id',
    '__v',
    'createdAt',
    'updatedAt',
    'slug',
    'previousSlugs',
    'reviewedByAdmin',
    'reviewedAt',
    'approvalRemarks',
    'extractedRaw',
  ]);
  const clone = {};
  Object.keys(raw).forEach((key) => {
    if (!omit.has(key)) clone[key] = raw[key];
  });
  return clone;
};

const buildProjectLookupQuery = (idParam) => {
  const id = String(idParam || '').trim();
  if (!id) return null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    return { $or: [{ _id: id }, { slug: id }] };
  }

  const slugRegex = new RegExp(`^${escapeRegex(id)}$`, 'i');
  return { $or: [{ slug: slugRegex }, { previousSlugs: slugRegex }] };
};

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseBooleanLike = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return undefined;
};

const buildProjectFilter = (query) => {
  const filter = {};
  const andConditions = [];

  if (query.location) {
    filter.location = { $regex: escapeRegex(query.location), $options: 'i' };
  }

  if (query.builder) {
    filter.builder = { $regex: escapeRegex(query.builder), $options: 'i' };
  }

  if (query.search) {
    const safe = escapeRegex(query.search);
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { location: { $regex: safe, $options: 'i' } },
      { builder: { $regex: safe, $options: 'i' } },
      { developer: { $regex: safe, $options: 'i' } },
    ];
  }

  const developerName = String(query.developer || '').trim();
  if (developerName) {
    const safe = escapeRegex(developerName);
    andConditions.push({
      $or: [
        { developer: { $regex: safe, $options: 'i' } },
        { builder: { $regex: safe, $options: 'i' } },
      ],
    });
  }

  if (query.area) {
    filter.area = { $regex: escapeRegex(query.area), $options: 'i' };
  }

  if (query.type) {
    filter.type = { $regex: `^${escapeRegex(query.type)}$`, $options: 'i' };
  }

  if (query.status) {
    filter.status = { $regex: `^${escapeRegex(query.status)}$`, $options: 'i' };
  }

  if (query.possession) {
    filter.possession = { $regex: escapeRegex(query.possession), $options: 'i' };
  }

  if (query.rera) {
    const hasRera = parseBooleanLike(query.rera);
    if (hasRera === true) {
      andConditions.push({ rera: { $exists: true, $ne: '' } });
    }
    if (hasRera === false) {
      andConditions.push({ $or: [{ rera: { $exists: false } }, { rera: '' }] });
    }
  }

  const amenities = toArray(query.amenities);
  if (amenities.length) {
    const amenitiesMatch = String(query.amenitiesMatch || 'all').trim().toLowerCase();
    if (amenitiesMatch === 'any') {
      filter.amenities = { $in: amenities };
    } else {
      filter.amenities = { $all: amenities };
    }
  }

  if (query.isPublished !== undefined) {
    const isPublished = parseBooleanLike(query.isPublished);
    if (typeof isPublished === 'boolean') {
      filter.isPublished = isPublished;
    }
  }

  const workflowStatus = String(query.workflowStatus || query.approvalStatus || query.lifecycle || '').trim().toLowerCase();
  if (workflowStatus && ['draft', 'approved', 'rejected'].includes(workflowStatus)) {
    filter.approvalStatus = workflowStatus;
  }

  const developerId = String(query.developerId || '').trim();
  if (developerId && mongoose.Types.ObjectId.isValid(developerId)) {
    filter.developerId = developerId;
  }

  if (andConditions.length) {
    filter.$and = andConditions;
  }

  return filter;
};

const buildPublicProjectFilter = (query) => {
  const baseFilter = buildProjectFilter(query);
  const andConditions = Array.isArray(baseFilter.$and) ? [...baseFilter.$and] : [];

  // Public catalog should only expose approved + published projects.
  andConditions.push({
    $or: [
      { approvalStatus: 'approved' },
      { approvalStatus: { $exists: false } },
    ],
  });

  andConditions.push({
    $or: [
      { isPublished: true },
      { isPublished: { $exists: false } },
    ],
  });

  return {
    ...baseFilter,
    $and: andConditions,
  };
};

const getProjects = async (req, res, next) => {
  try {
    const filter = buildPublicProjectFilter(req.query);
    const projection =
      'name title slug location locationLink builder developer area type status price priceRange pricePerSqft sizes units possession rera image images imageAlt gallery galleryAlts amenities brochureUrl costSheetUrl virtualTour latitude longitude developerId createdAt isFeatured isTrending isLuxury isReadyToMove isNewLaunch seoTitle seoDescription canonicalUrl ogImage specifications connectivity nearbyPlaces';

    const hasPaginationParams = req.query.page !== undefined || req.query.limit !== undefined;

    if (hasPaginationParams) {
      const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 48, maxLimit: 2000 });

      const [data, totalItems] = await Promise.all([
        Project.find(filter)
          .select(projection)
          .populate('developerId', 'name')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Project.countDocuments(filter),
      ]);

      return res.status(200).json({
        data,
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit) || 1,
      });
    }

    // Backward compatibility: if page/limit is not sent, keep array response shape.
    const projects = await Project.find(filter)
      .select(projection)
      .populate('developerId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json(projects);
  } catch (error) {
    return next(error);
  }
};

const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const lookup = buildProjectLookupQuery(id);
    if (!lookup) {
      return next({
        statusCode: 400,
        message: 'Project id or slug is required',
        errors: [],
      });
    }

    const project = await Project.findOne({
      ...lookup,
      $and: [
        {
          $or: [
            { approvalStatus: 'approved' },
            { approvalStatus: { $exists: false } },
          ],
        },
        {
          $or: [
            { isPublished: true },
            { isPublished: { $exists: false } },
          ],
        },
      ],
    })
      .select('-extractedRaw -approvalRemarks -reviewedByAdmin -__v')
      .populate('developerId', 'name')
      .lean();

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    res.setHeader('Cache-Control', 'no-store, max-age=0');
    const response = {
      ...project,
      pageLayout: project.pageLayout || { version: 1, mode: 'legacy', blocks: [], nav: [], seo: {} },
      masterPlan: project.masterPlan || { enabled: false, title: '', description: '', images: [], pdfUrl: '' },
      resolvedPage: resolveProjectPage(project),
      seoTitle: project.seoTitle
        ? formatMetaTitle(project.seoTitle)
        : formatMetaTitle(`${project.name} in ${project.location || 'Bengaluru'}`),
    };
    return res.status(200).json(response);
  } catch (error) {
    return next(error);
  }
};

const createProject = async (req, res, next) => {
  try {
    const errors = [];
    const payload = sanitizeProjectWritePayload(req.body);

    // Frontend compatibility: older admin UI sends `developer`, `image`, `gallery`
    if (!payload.builder && payload.developer) {
      payload.builder = payload.developer;
    }

    // Normalize images field
    if (!payload.images || (Array.isArray(payload.images) && payload.images.length === 0)) {
      const images = [];
      if (typeof payload.image === 'string' && payload.image.trim()) images.push(payload.image.trim());
      const gallery = toArray(payload.gallery);
      images.push(...gallery);
      payload.images = images;
    }

    if (!payload.name || !payload.name.trim()) {
      errors.push('Project name is required');
    }

    if (!payload.location || !payload.location.trim()) {
      errors.push('Location is required');
    }

    if (!payload.builder || !payload.builder.trim()) {
      errors.push('Builder is required');
    }

    if (!payload.priceRange || !payload.priceRange.trim()) {
      errors.push('Price range is required');
    }

    if (errors.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      });
    }

    payload.slug = await ensureUniqueSlug(payload.slug ? payload.slug : payload.name);
    payload.amenities = toArray(payload.amenities);
    payload.images = toArray(payload.images);
    payload.galleryAlts = toArray(payload.galleryAlts);
    payload.seoKeywords = toArray(payload.seoKeywords);
    if (payload.faqs !== undefined) {
      payload.faqs = normalizeFaqs(payload.faqs);
    }
    if (payload.developerId !== undefined) {
      const normalizedDeveloperId = String(payload.developerId || '').trim();
      if (!normalizedDeveloperId) {
        payload.developerId = null;
      } else if (!mongoose.Types.ObjectId.isValid(normalizedDeveloperId)) {
        return next({
          statusCode: 400,
          message: 'Validation failed',
          errors: ['Assigned developer is invalid'],
        });
      } else {
        payload.developerId = normalizedDeveloperId;
      }
    }
    payload.title = payload.title || payload.name;
    payload.price = payload.price || payload.priceRange;
    payload.approvalStatus = payload.approvalStatus || 'draft';
    payload.isPublished = payload.isPublished !== undefined ? Boolean(payload.isPublished) : false;

    let project;
    try {
      project = await Project.create(payload);
    } catch (err) {
      // If slug uniqueness race/dup happens, retry once with a unique suffix.
      if (err && err.code === 11000 && (err.keyPattern?.slug || err.keyValue?.slug)) {
        payload.slug = await ensureUniqueSlug(`${payload.slug}-${Date.now()}`);
        project = await Project.create(payload);
      } else {
        throw err;
      }
    }

    void appendProjectSheet(project.toObject ? project.toObject() : project).catch((err) => {
      const message = err && err.message ? err.message : String(err);
      console.error('[Google Sheets] Failed to append project row (admin create):', message);
    });

    return res.status(201).json({
      message: 'Project created successfully',
      data: project,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Admin: fetch any project by Mongo id or slug (drafts, unpublished, etc.).
 * Public GET /api/project/:id only returns approved + published listings.
 */
const getAdminProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { slug: id }] }
      : { slug: id };

    const project = await Project.findOne(query).lean();

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    await attachDeveloperProfiles(project);
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.status(200).json({
      ...project,
      pageLayout: project.pageLayout || { version: 1, mode: 'legacy', blocks: [], nav: [], seo: {} },
      masterPlan: project.masterPlan || { enabled: false, title: '', description: '', images: [], pdfUrl: '' },
      resolvedPage: resolveProjectPage(project),
    });
  } catch (error) {
    return next(error);
  }
};

const getAdminProjects = async (req, res, next) => {
  try {
    const filter = buildProjectFilter(req.query);
    const { page, limit, skip } = parsePagination(req.query, {
      defaultLimit: 100,
      maxLimit: 200,
    });

    const [data, totalItems] = await Promise.all([
      Project.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Project.countDocuments(filter),
    ]);

    await attachDeveloperProfiles(data);
    const withScore = data.map((project) => ({
      ...project,
      completeness: computeProjectCompleteness(project),
    }));
    return res.status(200).json({
      data: withScore,
      page,
      totalPages: Math.ceil(totalItems / limit) || 1,
      totalItems,
    });
  } catch (error) {
    return next(error);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const payload = sanitizeProjectWritePayload(req.body);

    // Frontend compatibility
    if (!payload.builder && payload.developer) {
      payload.builder = payload.developer;
    }

    if (payload.amenities !== undefined) {
      payload.amenities = toArray(payload.amenities);
    }

    if (payload.images !== undefined) {
      payload.images = toArray(payload.images);
    }

    if (payload.galleryAlts !== undefined) {
      payload.galleryAlts = toArray(payload.galleryAlts);
    }

    if (payload.seoKeywords !== undefined) {
      payload.seoKeywords = toArray(payload.seoKeywords);
    }

    if (payload.faqs !== undefined) {
      payload.faqs = normalizeFaqs(payload.faqs);
    }

    if (payload.developerId !== undefined) {
      const normalizedDeveloperId = String(payload.developerId || '').trim();
      if (!normalizedDeveloperId) {
        payload.developerId = null;
      } else if (!mongoose.Types.ObjectId.isValid(normalizedDeveloperId)) {
        return next({
          statusCode: 400,
          message: 'Validation failed',
          errors: ['Assigned developer is invalid'],
        });
      } else {
        payload.developerId = normalizedDeveloperId;
      }
    }

    if (payload.images === undefined && (payload.image !== undefined || payload.gallery !== undefined)) {
      const images = [];
      if (typeof payload.image === 'string' && payload.image.trim()) images.push(payload.image.trim());
      images.push(...toArray(payload.gallery));
      payload.images = images;
    }

    if (payload.name && !payload.slug) {
      payload.slug = await ensureUniqueSlug(payload.name, { excludeId: req.params.id });
    }

    if (payload.slug) {
      payload.slug = await ensureUniqueSlug(payload.slug, { excludeId: req.params.id });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next({
        statusCode: 400,
        message: 'Invalid project id',
        errors: [],
      });
    }

    const existing = await Project.findById(req.params.id).select('slug previousSlugs').lean();
    if (!existing) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    const oldSlug = String(existing.slug || '').trim();
    const newSlug = String(payload.slug || '').trim();
    const slugChanged = Boolean(newSlug && oldSlug && newSlug !== oldSlug);

    const update = { $set: payload };
    if (slugChanged) {
      update.$addToSet = { previousSlugs: oldSlug };
    }

    const project = await Project.findByIdAndUpdate(req.params.id, update, {
      returnDocument: 'after',
      runValidators: true,
    }).lean();

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    return res.status(200).json({
      message: 'Project updated successfully',
      data: project,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    return res.status(200).json({
      message: 'Project deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

const sanitizeShort = (value, maxLen = 300) => String(value || '').trim().slice(0, maxLen);

const attachDeveloperProfiles = async (projects) => {
  const list = Array.isArray(projects) ? projects : [projects];
  const ids = [...new Set(list.map((item) => String(item?.developerId || '')).filter(Boolean))];
  if (!ids.length) return projects;

  const [developers, users] = await Promise.all([
    Developer.find({ _id: { $in: ids } }).select('_id name username').lean(),
    User.find({ _id: { $in: ids } }).select('_id name phone email').lean(),
  ]);
  const profileMap = new Map();
  developers.forEach((item) =>
    profileMap.set(String(item._id), { _id: item._id, name: item.name, username: item.username })
  );
  users.forEach((item) => {
    if (!profileMap.has(String(item._id))) {
      profileMap.set(String(item._id), {
        _id: item._id,
        name: item.name,
        phone: item.phone,
        email: item.email,
      });
    }
  });

  list.forEach((item) => {
    const id = String(item?.developerId || '');
    if (id && profileMap.has(id)) {
      // eslint-disable-next-line no-param-reassign
      item.developerId = profileMap.get(id);
    }
  });

  return projects;
};

/**
 * Admin: publish a project (approved + visible on site). Same outcome as developer workflow "approve".
 */
const publishProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    project.approvalStatus = 'approved';
    project.isPublished = true;
    project.reviewedByAdmin = req.user._id;
    project.reviewedAt = new Date();

    if (req.body?.remarks !== undefined) {
      project.approvalRemarks = sanitizeShort(req.body.remarks, 300);
    }

    if (!project.slug) {
      project.slug = await ensureUniqueSlug(project.name);
    }

    await project.save();

    return res.status(200).json({
      message: 'Project published',
      data: project,
    });
  } catch (error) {
    return next(error);
  }
};

const rejectProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    project.approvalStatus = 'rejected';
    project.isPublished = false;
    project.reviewedByAdmin = req.user._id;
    project.reviewedAt = new Date();

    if (req.body?.remarks !== undefined) {
      project.approvalRemarks = sanitizeShort(req.body.remarks, 300);
    }

    await project.save();

    return res.status(200).json({
      message: 'Project rejected',
      data: project,
    });
  } catch (error) {
    return next(error);
  }
};

const draftProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    project.approvalStatus = 'draft';
    project.isPublished = false;
    project.reviewedByAdmin = req.user._id;
    project.reviewedAt = new Date();

    if (req.body?.remarks !== undefined) {
      project.approvalRemarks = sanitizeShort(req.body.remarks, 300);
    }

    await project.save();

    return res.status(200).json({
      message: 'Project moved to draft',
      data: project,
    });
  } catch (error) {
    return next(error);
  }
};

/** Hide from public site without changing approval workflow (stays approved/rejected/draft). */
const unpublishProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    project.isPublished = false;
    project.reviewedByAdmin = req.user._id;
    project.reviewedAt = new Date();

    if (req.body?.remarks !== undefined) {
      project.approvalRemarks = sanitizeShort(req.body.remarks, 300);
    }

    await project.save();

    return res.status(200).json({
      message: 'Project taken offline (unpublished)',
      data: project,
    });
  } catch (error) {
    return next(error);
  }
};


/**
 * Admin: publish the block-based page layout (mode → 'blocks'). Accepts an optional
 * { pageLayout } body to save-then-publish in one step; otherwise publishes the
 * layout already stored on the project. H1 count is validated but only warned on —
 * never blocks the publish (admin may intentionally have zero/duplicate H1 blocks briefly).
 */
const publishProjectLayout = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next({ statusCode: 400, message: 'Invalid project id', errors: [] });
    }
    const project = await Project.findById(req.params.id);
    if (!project) {
      return next({ statusCode: 404, message: 'Project not found', errors: [] });
    }

    const incoming = req.body?.pageLayout;
    const nextLayout = normalizePageLayout({
      ...(incoming !== undefined ? incoming : project.pageLayout),
      mode: 'blocks',
    });

    const warnings = [];
    const h1Count = countH1Blocks(nextLayout.blocks);
    if (h1Count !== 1) {
      warnings.push(
        h1Count === 0
          ? 'No H1 heading block found — add exactly one for SEO best practice.'
          : `Found ${h1Count} H1 heading blocks — exactly one is recommended for SEO.`,
      );
    }

    await saveRevision({
      targetType: 'projectLayout',
      targetId: project._id,
      snapshot: { pageLayout: project.pageLayout || {} },
      actor: req.user?._id || null,
      note: 'Auto-saved before publish',
    });

    project.pageLayout = nextLayout;
    await project.save();

    const plain = project.toObject();
    return res.status(200).json({
      message: 'Page layout published',
      warnings,
      data: {
        ...plain,
        resolvedPage: resolveProjectPage(plain),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Admin: roll back to legacy detailSections-based rendering. Blocks are preserved
 * on the project (mode flips to 'legacy') so publishing blocks again later is instant.
 */
const rollbackProjectLayout = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next({ statusCode: 400, message: 'Invalid project id', errors: [] });
    }
    const project = await Project.findById(req.params.id);
    if (!project) {
      return next({ statusCode: 404, message: 'Project not found', errors: [] });
    }

    await saveRevision({
      targetType: 'projectLayout',
      targetId: project._id,
      snapshot: { pageLayout: project.pageLayout || {} },
      actor: req.user?._id || null,
      note: 'Auto-saved before rollback',
    });

    const current = normalizePageLayout(project.pageLayout);
    project.pageLayout = { ...current, mode: 'legacy' };
    await project.save();

    const plain = project.toObject();
    return res.status(200).json({
      message: 'Page layout rolled back to legacy rendering',
      data: {
        ...plain,
        resolvedPage: resolveProjectPage(plain),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/** GET /admin/project/:id/layout/revisions */
const listProjectLayoutRevisions = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next({ statusCode: 400, message: 'Invalid project id', errors: [] });
    }
    const revisions = await listRevisions({
      targetType: 'projectLayout',
      targetId: req.params.id,
      limit: 30,
    });
    return res.status(200).json({ data: revisions });
  } catch (error) {
    return next(error);
  }
};

const cloneProject = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next({ statusCode: 400, message: 'Invalid project id', errors: [] });
    }
    const source = await Project.findById(req.params.id);
    if (!source) {
      return next({ statusCode: 404, message: 'Project not found', errors: [] });
    }

    const payload = cloneableFieldsFromDoc(source);
    const baseName = String(payload.name || 'Project').trim() || 'Project';
    payload.name = `${baseName} (Copy)`;
    payload.title = payload.name;
    payload.slug = await ensureUniqueSlug(`${payload.slug || baseName}-copy`);
    payload.previousSlugs = [];
    payload.approvalStatus = 'draft';
    payload.isPublished = false;
    payload.createdBy = 'admin';
    payload.createdAt = new Date();

    const project = await Project.create(payload);
    return res.status(201).json({
      message: 'Project cloned as draft',
      data: project,
      completeness: computeProjectCompleteness(project.toObject ? project.toObject() : project),
    });
  } catch (error) {
    return next(error);
  }
};

const bulkPublishProjects = async (req, res, next) => {
  try {
    const ids = parseIdList(req.body);
    const result = await Project.updateMany(
      { _id: { $in: ids } },
      {
        $set: {
          approvalStatus: 'approved',
          isPublished: true,
          reviewedByAdmin: req.user._id,
          reviewedAt: new Date(),
        },
      },
    );
    return res.status(200).json({
      message: 'Projects published',
      data: { matched: result.matchedCount ?? result.n, modified: result.modifiedCount ?? result.nModified, ids },
    });
  } catch (error) {
    if (error?.statusCode === 400) {
      return next({ statusCode: 400, message: error.message, errors: error.errors || [] });
    }
    return next(error);
  }
};

const bulkArchiveProjects = async (req, res, next) => {
  try {
    const ids = parseIdList(req.body);
    const result = await Project.updateMany(
      { _id: { $in: ids } },
      {
        $set: {
          approvalStatus: 'draft',
          isPublished: false,
          reviewedByAdmin: req.user._id,
          reviewedAt: new Date(),
        },
      },
    );
    return res.status(200).json({
      message: 'Projects archived',
      data: { matched: result.matchedCount ?? result.n, modified: result.modifiedCount ?? result.nModified, ids },
    });
  } catch (error) {
    if (error?.statusCode === 400) {
      return next({ statusCode: 400, message: error.message, errors: error.errors || [] });
    }
    return next(error);
  }
};

const bulkDeleteProjects = async (req, res, next) => {
  try {
    const ids = parseIdList(req.body);
    const result = await Project.deleteMany({ _id: { $in: ids } });
    return res.status(200).json({
      message: 'Projects deleted',
      data: { deleted: result.deletedCount ?? result.n, ids },
    });
  } catch (error) {
    if (error?.statusCode === 400) {
      return next({ statusCode: 400, message: error.message, errors: error.errors || [] });
    }
    return next(error);
  }
};

const bulkExportProjects = async (req, res, next) => {
  try {
    // Require explicit ids — empty body must not dump the entire catalog.
    const ids = parseIdList(req.body, { requireNonEmpty: true });
    const projects = await Project.find({ _id: { $in: ids } }).lean();
    return res.status(200).json({
      message: 'Export ready',
      exportedAt: new Date().toISOString(),
      count: projects.length,
      data: projects,
    });
  } catch (error) {
    if (error?.statusCode === 400) {
      return next({ statusCode: 400, message: error.message, errors: error.errors || [] });
    }
    return next(error);
  }
};

const bulkImportProjects = async (req, res, next) => {
  try {
    const rows = Array.isArray(req.body?.projects)
      ? req.body.projects
      : Array.isArray(req.body?.data)
        ? req.body.data
        : Array.isArray(req.body)
          ? req.body
          : [];

    if (!rows.length) {
      return next({ statusCode: 400, message: 'No projects to import', errors: [] });
    }

    const created = [];
    const errors = [];

    for (let index = 0; index < Math.min(rows.length, 100); index += 1) {
      try {
        const payload = sanitizeProjectWritePayload(rows[index] || {});
        if (!payload.builder && payload.developer) payload.builder = payload.developer;
        if (!payload.name || !payload.location || !payload.builder || !payload.priceRange) {
          errors.push({ index, message: 'Missing required fields (name, location, builder/developer, priceRange)' });
          continue;
        }
        // eslint-disable-next-line no-await-in-loop
        payload.slug = await ensureUniqueSlug(payload.slug || payload.name);
        payload.amenities = toArray(payload.amenities);
        payload.images = toArray(payload.images);
        payload.gallery = toArray(payload.gallery);
        payload.galleryAlts = toArray(payload.galleryAlts);
        payload.seoKeywords = toArray(payload.seoKeywords);
        if (payload.faqs !== undefined) payload.faqs = normalizeFaqs(payload.faqs);
        payload.title = payload.title || payload.name;
        payload.price = payload.price || payload.priceRange;
        payload.approvalStatus = 'draft';
        payload.isPublished = false;
        payload.previousSlugs = [];
        payload.createdBy = 'admin';
        delete payload._id;
        delete payload.id;

        // eslint-disable-next-line no-await-in-loop
        const project = await Project.create(payload);
        created.push(project._id);
      } catch (err) {
        const { looksSensitive } = require('../utils/safeClientError');
        const raw = err?.message ? String(err.message) : '';
        errors.push({
          index,
          message: !raw || looksSensitive(raw) ? 'Import failed' : raw.slice(0, 160),
        });
      }
    }

    return res.status(201).json({
      message: `Imported ${created.length} project(s)`,
      data: { createdCount: created.length, created, errors },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  getAdminProjectById,
  getAdminProjects,
  updateProject,
  deleteProject,
  publishProject,
  rejectProject,
  draftProject,
  unpublishProject,
  publishProjectLayout,
  rollbackProjectLayout,
  listProjectLayoutRevisions,
  cloneProject,
  bulkPublishProjects,
  bulkArchiveProjects,
  bulkDeleteProjects,
  bulkExportProjects,
  bulkImportProjects,
  computeProjectCompleteness,
  sanitizeProjectWritePayload,
};
