const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const User = require('../models/User');
const Project = require('../models/Project');
const { logUserActivity } = require('../utils/activityLogger');
const { appendWhyPropzSheet, appendWhatsAppSheet, isWhyPropzLead } = require('../utils/googleSheets');

/** Canonical pipeline (API + new records). Legacy DB values normalized in serializeLead. */
const STATUS_VALUES = [
  'New',
  'Contacted',
  'Site Visit Scheduled',
  'Negotiation',
  'Closed',
];

const SOURCE_VALUES = [
  'Chatbot',
  'Site Visit',
  'shortlist_booking',
  'Form',
  'WhatsApp',
  'Phone Call',
  'Referral',
  'Website',
  'MagicBricks',
  '99Acres',
  'Walk-in',
  'CRM',
];

/** Public marketing capture (rate-limited). Excludes CRM-only source. */
const PUBLIC_LEAD_SOURCES = SOURCE_VALUES.filter((s) => s !== 'CRM');

const serializeLead = (doc) => {
  const o = doc.toObject ? doc.toObject({ versionKey: false }) : { ...doc };
  if (o.status === 'Site Visit') {
    o.status = 'Site Visit Scheduled';
  }
  if (o.status === 'Booked') {
    o.status = 'Negotiation';
  }
  return o;
};

const getStartOfTodayIST = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  if (!y || !m || !d) {
    const fallback = new Date();
    fallback.setHours(0, 0, 0, 0);
    return fallback;
  }
  return new Date(`${y}-${m}-${d}T00:00:00+05:30`);
};

const resolveDefaultAssignee = async () => {
  const envId = String(process.env.DEFAULT_LEAD_ASSIGNEE_ID || '').trim();
  if (envId && mongoose.Types.ObjectId.isValid(envId)) {
    const u = await User.findById(envId).select('_id');
    if (u) {
      return u._id;
    }
  }
  const envEmail = String(process.env.DEFAULT_LEAD_ASSIGNEE_EMAIL || '').trim().toLowerCase();
  if (envEmail) {
    const u = await User.findOne({ email: envEmail }).select('_id');
    if (u) {
      return u._id;
    }
  }
  const agent = await User.findOne({ role: 'agent' }).sort({ createdAt: 1 }).select('_id');
  return agent?._id || null;
};

const createActivityEntry = (message, createdBy, type = 'update') => ({
  type,
  message,
  createdBy,
  createdAt: new Date(),
});

const sanitizeNote = (note) => String(note || '').trim();
const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '').slice(-10);
const collectUnknownKeys = (input, allowedKeys = []) =>
  Object.keys(input || {}).filter((key) => !allowedKeys.includes(key));
const normalizeStringArray = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .slice(0, 50);
};

const normalizeFollowUpDate = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.max(parseInt(query.limit, 10) || 20, 1);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/** Escape special regex characters to prevent ReDoS from untrusted query strings. */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildLeadFilter = (query) => {
  const filter = {};

  if (query.status) {
    const s = String(query.status);
    if (s === 'Site Visit Scheduled') {
      filter.status = { $in: ['Site Visit Scheduled', 'Site Visit'] };
    } else if (s === 'Negotiation') {
      filter.status = { $in: ['Negotiation', 'Booked'] };
    } else {
      filter.status = s;
    }
  } else if (query.pipeline === 'open') {
    filter.status = { $ne: 'Closed' };
  }

  if (query.phone) {
    filter.phone = { $regex: escapeRegex(String(query.phone).slice(0, 20)), $options: 'i' };
  }

  if (query.location) {
    filter.location = { $regex: escapeRegex(String(query.location).slice(0, 80)), $options: 'i' };
  }

  const projectSearch = query.projectInterested || query.project;
  if (projectSearch && String(projectSearch).trim()) {
    filter.projectInterested = {
      $regex: escapeRegex(String(projectSearch).trim().slice(0, 120)),
      $options: 'i',
    };
  }

  if (query.source) {
    filter.source = query.source;
  }

  if (query.search) {
    const safe = escapeRegex(String(query.search).slice(0, 100));
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { phone: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
    ];
  }

  const followUp = String(query.followUp || '').trim().toLowerCase();
  if (followUp === 'overdue') {
    filter.nextFollowUpAt = { $lt: new Date() };
    if (!query.status) {
      filter.status = { $ne: 'Closed' };
    }
  } else if (followUp === 'unset' || followUp === 'none') {
    const unsetFollowUp = {
      $or: [{ nextFollowUpAt: null }, { nextFollowUpAt: { $exists: false } }],
    };
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, unsetFollowUp];
      delete filter.$or;
    } else {
      Object.assign(filter, unsetFollowUp);
    }
  } else if (followUp === 'week' || followUp === 'upcoming') {
    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + 7);
    end.setHours(23, 59, 59, 999);
    filter.nextFollowUpAt = { $gte: start, $lte: end };
  }

  const from = query.followUpFrom ? new Date(query.followUpFrom) : null;
  const to = query.followUpTo ? new Date(query.followUpTo) : null;
  if (from && to && !Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime())) {
    filter.nextFollowUpAt = { $gte: from, $lte: to };
  }

  return filter;
};

const createLead = async (req, res, next) => {
  try {
    const allowedKeys = [
      'name',
      'phone',
      'email',
      'budget',
      'configuration',
      'location',
      'projectInterested',
      'source',
      'status',
      'nextFollowUpAt',
      'note',
      'userId',
      'selectedProjects',
      'preferredVisitDate',
      'preferredVisitTime',
      'assignedAgent',
    ];
    const unknownKeys = collectUnknownKeys(req.body, allowedKeys);
    if (unknownKeys.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: [`Unsupported fields: ${unknownKeys.join(', ')}`],
      });
    }

    const errors = [];
    const { name } = req.body;
    const normalizedPhone = normalizePhone(req.body.phone);
    const normalizedName = String(name || '').trim();

    if (!normalizedName) {
      errors.push('Lead name is required');
    }

    if (!/^\d{10}$/.test(normalizedPhone)) {
      errors.push('Phone number must be exactly 10 digits');
    }

    if (req.body.source !== undefined && !SOURCE_VALUES.includes(req.body.source)) {
      errors.push('Invalid source');
    }

    if (req.body.status !== undefined && !STATUS_VALUES.includes(req.body.status)) {
      errors.push('Invalid status');
    }

    if (errors.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      });
    }

    const actorName = req.user?.name || 'System';
    const noteBody = sanitizeNote(req.body.note);
    const nextFollowUpAt = normalizeFollowUpDate(req.body.nextFollowUpAt);

    if (req.body.nextFollowUpAt !== undefined && nextFollowUpAt === undefined) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['Invalid follow-up date'],
      });
    }

    const leadPayload = {
      name: normalizedName,
      phone: normalizedPhone,
      budget: String(req.body.budget || '').trim(),
      configuration: String(req.body.configuration || '').trim(),
      location: String(req.body.location || '').trim(),
      projectInterested: String(req.body.projectInterested || '').trim(),
      source:
        req.body.source && SOURCE_VALUES.includes(req.body.source) ? req.body.source : 'Website',
      status:
        req.body.status && STATUS_VALUES.includes(req.body.status) ? req.body.status : 'New',
      nextFollowUpAt,
      notes: noteBody
        ? [{ body: noteBody, createdBy: actorName, createdAt: new Date() }]
        : [],
      activityTimeline: [
        createActivityEntry('Lead created', actorName, 'created'),
        ...(noteBody ? [createActivityEntry('Added an internal note', actorName, 'note')] : []),
        ...(nextFollowUpAt
          ? [
              createActivityEntry(
                `Scheduled follow-up for ${nextFollowUpAt.toLocaleDateString('en-IN')}`,
                actorName,
                'follow-up',
              ),
            ]
          : []),
      ],
      userId: String(req.body.userId || req.user?._id || '').trim(),
      selectedProjects: normalizeStringArray(req.body.selectedProjects),
      preferredVisitDate: String(req.body.preferredVisitDate || '').trim(),
      preferredVisitTime: String(req.body.preferredVisitTime || '').trim(),
    };

    const trimmedEmail = String(req.body.email || '').trim().toLowerCase();
    if (trimmedEmail) {
      leadPayload.email = trimmedEmail;
    }

    if (req.body.assignedAgent !== undefined && req.user?.role !== 'agent') {
      leadPayload.assignedAgent = req.body.assignedAgent || null;
    }

    if (req.user?.role === 'agent') {
      leadPayload.assignedAgent = req.user._id;
      if (!leadPayload.source || leadPayload.source === 'Website') {
        leadPayload.source = 'CRM';
      }
    } else if (req.body.assignedAgent !== undefined) {
      leadPayload.assignedAgent = req.body.assignedAgent || null;
    }

    const lead = await Lead.create(leadPayload);

    await logUserActivity({
      req,
      action: 'lead.create',
      entityType: 'lead',
      entityId: lead._id,
      entityName: lead.name,
      details: `Created lead ${lead.name}`,
      metadata: { status: lead.status, source: lead.source },
    });

    return res.status(201).json({
      message: 'Lead created successfully',
      data: serializeLead(lead),
    });
  } catch (error) {
    return next(error);
  }
};

const getLeadSort = (query) => {
  const sort = String(query.sort || '').trim().toLowerCase();
  if (sort === 'followup' || sort === 'follow_up') {
    return { nextFollowUpAt: 1, createdAt: -1 };
  }
  return { createdAt: -1 };
};

const getLeads = async (req, res, next) => {
  try {
    const filter = buildLeadFilter(req.query);
    if (req.restrictToAssignedLeads && req.user?._id) {
      filter.assignedAgent = req.user._id;
    }
    const { page, limit, skip } = parsePagination(req.query);

    const [rawLeads, totalItems] = await Promise.all([
      Lead.find(filter)
        .populate('assignedAgent', 'name phone email role')
        .sort(getLeadSort(req.query))
        .skip(skip)
        .limit(limit),
      Lead.countDocuments(filter),
    ]);

    const data = rawLeads.map(serializeLead);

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

/** Pipeline counts (scope: agent = assigned only; admin = all). Ignores search/status filters. */
const getLeadStats = async (req, res, next) => {
  try {
    const filter = {};
    if (req.restrictToAssignedLeads && req.user?._id) {
      filter.assignedAgent = req.user._id;
    }

    const now = new Date();
    const startIST = getStartOfTodayIST();

    const [open, overdue, siteVisit, negotiation, closed, total] = await Promise.all([
      Lead.countDocuments({ ...filter, status: { $ne: 'Closed' } }),
      Lead.countDocuments({
        ...filter,
        status: { $ne: 'Closed' },
        nextFollowUpAt: { $lt: now },
      }),
      Lead.countDocuments({
        ...filter,
        status: { $in: ['Site Visit Scheduled', 'Site Visit'] },
      }),
      Lead.countDocuments({
        ...filter,
        status: { $in: ['Negotiation', 'Booked'] },
      }),
      Lead.countDocuments({ ...filter, status: 'Closed' }),
      Lead.countDocuments(filter),
    ]);

    const data = {
      open,
      overdue,
      siteVisit,
      negotiation,
      closed,
      total,
      /** @deprecated use negotiation */
      booked: negotiation,
    };

    const leadsTodayFilter = { ...filter, createdAt: { $gte: startIST } };
    data.leadsToday = await Lead.countDocuments(leadsTodayFilter);

    if (!req.restrictToAssignedLeads) {
      const [projectCount, assignedCount] = await Promise.all([
        Project.countDocuments({ isPublished: true }),
        Lead.countDocuments({ assignedAgent: { $ne: null } }),
      ]);
      data.projectCount = projectCount;
      data.assignedCount = assignedCount;
    }

    return res.status(200).json({
      data,
    });
  } catch (error) {
    return next(error);
  }
};

const updateLead = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id).populate('assignedAgent', 'name phone email role');

    if (!lead) {
      return next({
        statusCode: 404,
        message: 'Lead not found',
        errors: [],
      });
    }

    if (req.user?.role === 'agent') {
      const assignedId = lead.assignedAgent?._id
        ? String(lead.assignedAgent._id)
        : lead.assignedAgent
          ? String(lead.assignedAgent)
          : '';
      if (assignedId !== String(req.user._id)) {
        return next({
          statusCode: 403,
          message: 'You can only update leads assigned to you',
          errors: [],
        });
      }
    }

    const errors = [];
    const actorName = req.user?.name || 'Admin';
    const payload = {};

    const allowedFields = [
      'name',
      'phone',
      'budget',
      'configuration',
      'location',
      'projectInterested',
      'source',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        payload[field] = req.body[field];
      }
    });

    if (req.body.configuration !== undefined) {
      payload.configuration = String(req.body.configuration || '').trim();
    }

    if (req.body.phone !== undefined) {
      const p = normalizePhone(req.body.phone);
      if (!/^\d{10}$/.test(p)) {
        errors.push('Phone number must be exactly 10 digits');
      } else {
        payload.phone = p;
      }
    }

    if (req.body.name !== undefined) {
      payload.name = String(req.body.name || '').trim();
      if (!payload.name) {
        errors.push('Lead name cannot be empty');
      }
    }

    if (req.body.source !== undefined) {
      if (!SOURCE_VALUES.includes(req.body.source)) {
        errors.push('Invalid source value');
      }
    }

    if (req.body.email !== undefined) {
      const e = String(req.body.email || '').trim().toLowerCase();
      payload.email = e || undefined;
    }

    if (req.body.status !== undefined) {
      if (!STATUS_VALUES.includes(req.body.status)) {
        errors.push('Invalid status value');
      } else {
        payload.status = req.body.status;
      }
    }

    if (req.body.assignedAgent !== undefined && req.user?.role !== 'agent') {
      payload.assignedAgent = req.body.assignedAgent || null;
    }

    if (req.body.nextFollowUpAt !== undefined) {
      const normalizedFollowUpDate = normalizeFollowUpDate(req.body.nextFollowUpAt);
      if (normalizedFollowUpDate === undefined) {
        errors.push('Invalid follow-up date');
      } else {
        payload.nextFollowUpAt = normalizedFollowUpDate;
      }
    }

    const noteBody = sanitizeNote(req.body.note);

    if (req.body.note !== undefined && !noteBody) {
      errors.push('Note cannot be empty');
    }

    if (errors.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      });
    }

    const previousStatus = lead.status;
    const previousAssignedAgentId = lead.assignedAgent?._id ? String(lead.assignedAgent._id) : '';
    const previousAssignedAgentName = lead.assignedAgent?.name || 'Unassigned';
    const previousFollowUpAt = lead.nextFollowUpAt ? new Date(lead.nextFollowUpAt).toISOString() : '';

    Object.assign(lead, payload);

    if (req.body.email !== undefined && !payload.email) {
      lead.set('email', undefined);
    }

    if (payload.status !== undefined && payload.status !== previousStatus) {
      lead.activityTimeline.push(
        createActivityEntry(`Status changed from ${previousStatus || 'Unknown'} to ${payload.status}`, actorName, 'status'),
      );

      await logUserActivity({
        req,
        action: 'lead.status.update',
        entityType: 'lead',
        entityId: lead._id,
        entityName: lead.name,
        details: `Changed status from ${previousStatus || 'Unknown'} to ${payload.status}`,
        metadata: { previousStatus, nextStatus: payload.status },
      });
    }

    if (req.body.assignedAgent !== undefined) {
      const nextAssignedAgentId = payload.assignedAgent ? String(payload.assignedAgent) : '';
      if (nextAssignedAgentId !== previousAssignedAgentId) {
        let nextAssignedAgentName = 'Unassigned';

        if (payload.assignedAgent) {
          const assignedUser = await User.findById(payload.assignedAgent).select('name');
          nextAssignedAgentName = assignedUser?.name || 'Assigned agent';
        }

        lead.activityTimeline.push(
          createActivityEntry(`Assigned lead from ${previousAssignedAgentName} to ${nextAssignedAgentName}`, actorName, 'assignment'),
        );

        await logUserActivity({
          req,
          action: 'lead.assignment.update',
          entityType: 'lead',
          entityId: lead._id,
          entityName: lead.name,
          details: `Changed assignment from ${previousAssignedAgentName} to ${nextAssignedAgentName}`,
          metadata: {
            previousAssignedAgentId,
            nextAssignedAgentId,
            previousAssignedAgentName,
            nextAssignedAgentName,
          },
        });
      }
    }

    if (req.body.nextFollowUpAt !== undefined) {
      const nextFollowUpAt = payload.nextFollowUpAt ? new Date(payload.nextFollowUpAt).toISOString() : '';
      if (nextFollowUpAt !== previousFollowUpAt) {
        lead.activityTimeline.push(
          createActivityEntry(
            payload.nextFollowUpAt
              ? `Set next follow-up for ${new Date(payload.nextFollowUpAt).toLocaleDateString('en-IN')}`
              : 'Cleared next follow-up date',
            actorName,
            'follow-up',
          ),
        );

        await logUserActivity({
          req,
          action: 'lead.followup.update',
          entityType: 'lead',
          entityId: lead._id,
          entityName: lead.name,
          details: payload.nextFollowUpAt
            ? `Set next follow-up for ${new Date(payload.nextFollowUpAt).toLocaleDateString('en-IN')}`
            : 'Cleared next follow-up date',
          metadata: { previousFollowUpAt, nextFollowUpAt },
        });
      }
    }

    if (noteBody) {
      lead.notes.push({
        body: noteBody,
        createdBy: actorName,
        createdAt: new Date(),
      });
      lead.activityTimeline.push(createActivityEntry('Added an internal note', actorName, 'note'));

      await logUserActivity({
        req,
        action: 'lead.note.add',
        entityType: 'lead',
        entityId: lead._id,
        entityName: lead.name,
        details: 'Added an internal note',
        metadata: { noteLength: noteBody.length },
      });
    }

    await lead.save();
    await lead.populate('assignedAgent', 'name phone email role');

    return res.status(200).json({
      message: 'Lead updated successfully',
      data: serializeLead(lead),
    });
  } catch (error) {
    return next(error);
  }
};

const createPublicLead = async (req, res, next) => {
  try {
    const allowedKeys = [
      'name',
      'phone',
      'email',
      'source',
      'note',
      'location',
      'budget',
      'configuration',
      'projectInterested',
      'userId',
      'selectedProjects',
      'preferredVisitDate',
      'preferredVisitTime',
      'nextFollowUpAt',
      'website',
      'recaptchaToken',
      'turnstileToken',
      'captchaToken',
    ];
    const unknownKeys = collectUnknownKeys(req.body, allowedKeys);
    if (unknownKeys.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: [`Unsupported fields: ${unknownKeys.join(', ')}`],
      });
    }

    if (req.body && String(req.body.website || '').trim()) {
      return res.status(400).json({ message: 'Invalid request', errors: [] });
    }

    const errors = [];
    const actorName = 'Website';
    const { name } = req.body;
    const normalizedPhone = normalizePhone(req.body.phone);
    const normalizedName = String(name || '').trim();
    const source = String(req.body.source || '').trim();

    if (!normalizedName) {
      errors.push('Lead name is required');
    }

    if (!/^\d{10}$/.test(normalizedPhone)) {
      errors.push('Phone number must be exactly 10 digits');
    }

    if (!PUBLIC_LEAD_SOURCES.includes(source)) {
      errors.push('Invalid source');
    }

    if (errors.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      });
    }

    const noteBody = sanitizeNote(req.body.note);
    const nextFollowUpAt = normalizeFollowUpDate(req.body.nextFollowUpAt);

    if (req.body.nextFollowUpAt !== undefined && nextFollowUpAt === undefined) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['Invalid follow-up date'],
      });
    }

    const assignedAgent = await resolveDefaultAssignee();

    const leadPayload = {
      name: normalizedName,
      phone: normalizedPhone,
      budget: String(req.body.budget || '').trim(),
      configuration: String(req.body.configuration || '').trim(),
      location: String(req.body.location || '').trim(),
      projectInterested: String(req.body.projectInterested || '').trim(),
      source,
      status: 'New',
      assignedAgent,
      nextFollowUpAt,
      notes: noteBody
        ? [{ body: noteBody, createdBy: actorName, createdAt: new Date() }]
        : [],
      activityTimeline: [
        createActivityEntry('Lead created (public)', actorName, 'created'),
        ...(noteBody ? [createActivityEntry('Added an internal note', actorName, 'note')] : []),
        ...(nextFollowUpAt
          ? [
              createActivityEntry(
                `Scheduled follow-up for ${nextFollowUpAt.toLocaleDateString('en-IN')}`,
                actorName,
                'follow-up',
              ),
            ]
          : []),
      ],
      userId: String(req.body.userId || '').trim(),
      selectedProjects: normalizeStringArray(req.body.selectedProjects),
      preferredVisitDate: String(req.body.preferredVisitDate || '').trim(),
      preferredVisitTime: String(req.body.preferredVisitTime || '').trim(),
    };

    const trimmedEmail = String(req.body.email || '').trim().toLowerCase();
    if (trimmedEmail) {
      leadPayload.email = trimmedEmail;
    }

    const lead = await Lead.create(leadPayload);

    if (isWhyPropzLead(leadPayload.projectInterested)) {
      const notePreview =
        Array.isArray(lead.notes) && lead.notes[0]?.body ? String(lead.notes[0].body).slice(0, 500) : '';
      appendWhyPropzSheet({
        name: lead.name,
        phone: lead.phone,
        email: lead.email || '',
        projectInterested: lead.projectInterested || '',
        location: lead.location || '',
        source: lead.source || '',
        budget: lead.budget || '',
        note: notePreview,
        leadId: String(lead._id),
      });
    }

    if (String(lead.source || '').toLowerCase() === 'whatsapp') {
      appendWhatsAppSheet({
        name: lead.name,
        phone: lead.phone,
        projectInterested: lead.projectInterested || '',
        location: lead.location || '',
        leadId: String(lead._id),
      });
    }

    return res.status(201).json({
      message: 'Lead created successfully',
      data: serializeLead(lead),
    });
  } catch (error) {
    return next(error);
  }
};

const deleteLead = async (req, res, next) => {
  try {
    if (req.user?.role === 'agent') {
      return next({
        statusCode: 403,
        message: 'Only admins can delete leads',
        errors: [],
      });
    }

    const lead = await Lead.findByIdAndDelete(req.params.id);

    if (!lead) {
      return next({
        statusCode: 404,
        message: 'Lead not found',
        errors: [],
      });
    }

    await logUserActivity({
      req,
      action: 'lead.delete',
      entityType: 'lead',
      entityId: lead._id,
      entityName: lead.name,
      details: `Deleted lead ${lead.name}`,
      metadata: { status: lead.status, source: lead.source },
    });

    return res.status(200).json({
      message: 'Lead deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createLead,
  createPublicLead,
  getLeads,
  getLeadStats,
  updateLead,
  deleteLead,
};