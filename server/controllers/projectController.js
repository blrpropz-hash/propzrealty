const mongoose = require('mongoose');
const Project = require('../models/Project');
const Developer = require('../models/Developer');
const User = require('../models/User');
const { appendProjectSheet } = require('../utils/googleSheets');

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
      'name title slug location locationLink builder developer area type status price priceRange pricePerSqft sizes units possession rera image images imageAlt gallery galleryAlts amenities brochureUrl costSheetUrl virtualTour latitude longitude developerId createdAt';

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

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { slug: id }] }
      : { slug: id };

    const project = await Project.findOne({
      ...query,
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
      .populate('developerId', 'name');

    if (!project) {
      return next({
        statusCode: 404,
        message: 'Project not found',
        errors: [],
      });
    }

    return res.status(200).json(project);
  } catch (error) {
    return next(error);
  }
};

const createProject = async (req, res, next) => {
  try {
    const errors = [];
    const payload = { ...req.body };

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
    return res.status(200).json(project);
  } catch (error) {
    return next(error);
  }
};

const getAdminProjects = async (req, res, next) => {
  try {
    const filter = buildProjectFilter(req.query);
    const { page, limit, skip } = parsePagination(req.query, {
      defaultLimit: 100,
      maxLimit: 5000,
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

const updateProject = async (req, res, next) => {
  try {
    const payload = { ...req.body };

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

    const project = await Project.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });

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
};