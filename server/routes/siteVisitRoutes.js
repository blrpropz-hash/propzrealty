const express = require('express');
const mongoose = require('mongoose');
const SiteVisit = require('../models/SiteVisit');
const Project = require('../models/Project');
const { logUserActivity } = require('../utils/activityLogger');
const { appendSiteVisitSheet } = require('../utils/googleSheets');
const { verifyToken } = require('../middleware/authMiddleware');
const { siteVisitLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

router.use(verifyToken);

router.post('/', siteVisitLimiter, async (req, res, next) => {
  try {
    const { projectId, projectName, location, date, time } = req.body || {};
    const normalizedDate = String(date || '').trim();
    const normalizedTime = String(time || '').trim();

    if (!normalizedDate || !normalizedTime) {
      return res.status(400).json({ message: 'date and time are required' });
    }

    if (!DATE_REGEX.test(normalizedDate)) {
      return res.status(400).json({ message: 'date must be in YYYY-MM-DD format' });
    }

    if (!TIME_REGEX.test(normalizedTime)) {
      return res.status(400).json({ message: 'time must be in HH:mm 24-hour format' });
    }

    let project = null;

    if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
      project = await Project.findById(projectId).select('name location area');
    }

    const normalizedProjectName = String(projectName || project?.name || '').trim();
    const normalizedLocation = String(location || project?.location || project?.area || '').trim();

    if (!project && !normalizedProjectName) {
      return res.status(400).json({ message: 'Project name is required when projectId is unavailable' });
    }

    if (!normalizedLocation) {
      return res.status(400).json({ message: 'Project location is required for booking' });
    }

    const duplicateVisit = await SiteVisit.findOne({
      user: req.user._id,
      date: normalizedDate,
      time: normalizedTime,
      projectName: normalizedProjectName,
    }).select('_id');

    if (duplicateVisit) {
      return res.status(409).json({ message: 'This site visit is already booked' });
    }

    const visit = await SiteVisit.create({
      user: req.user._id,
      projectId: project?._id || null,
      projectName: normalizedProjectName,
      location: normalizedLocation,
      date: normalizedDate,
      time: normalizedTime,
    });

    await logUserActivity({
      req,
      action: 'site-visit.booked',
      entityType: 'site-visit',
      entityId: String(visit._id),
      entityName: normalizedProjectName,
      details: `Booked site visit for ${normalizedProjectName} on ${normalizedDate} at ${normalizedTime}`,
      metadata: {
        visitId: String(visit._id),
        projectId: project?._id ? String(project._id) : null,
        projectName: normalizedProjectName,
        location: normalizedLocation,
        date: normalizedDate,
        time: normalizedTime,
      },
    });

    await appendSiteVisitSheet({
      name: req.user.name,
      phone: req.user.phone,
      email: req.user.email,
      projectName: normalizedProjectName,
      location: normalizedLocation,
      date: normalizedDate,
      time: normalizedTime,
      visitId: String(visit._id),
    });

    return res.status(201).json({ message: 'Site visit booked', data: visit });
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { date } = req.query;
    const filter = { user: req.user._id };
    if (date) filter.date = String(date);

    const visits = await SiteVisit.find(filter)
      .sort({ date: 1, time: 1, createdAt: 1 })
      .lean();

    return res.status(200).json(visits);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

