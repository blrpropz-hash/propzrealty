const mongoose = require('mongoose');
const Project = require('../models/Project');
const BlogPost = require('../models/BlogPost');
const ImportJob = require('../models/ImportJob');
const { runProjectImportPipeline } = require('../lib/cms/import/projectImportPipeline');
const { applyProjectImport } = require('../lib/cms/import/applyProjectImport');
const { runBlogImportPipeline, applyBlogImport } = require('../lib/cms/import/blogImportPipeline');

/** Build the { html | buffer/mimetype/filename | googleDocUrl } shape pipelines expect. */
const buildIngestInput = (req) => {
  const googleDocUrl = String(req.body?.googleDocUrl || req.body?.url || '').trim();
  if (req.file) {
    return {
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
      filename: req.file.originalname,
    };
  }
  if (googleDocUrl) return { googleDocUrl };
  const html = typeof req.body?.html === 'string' ? req.body.html : '';
  if (html.trim()) return { html };
  return null;
};

const recordImportJob = async ({ sourceType, targetType, targetId = null, status, report, changedFields = [], actor = null, note = '' }) => {
  try {
    return await ImportJob.create({ sourceType, targetType, targetId, status, report, changedFields, actor, note });
  } catch (err) {
    console.error('[cmsImportController] Failed to record ImportJob:', err?.message || err);
    return null;
  }
};

/** POST /admin/import/project — preview only, no write. */
const previewProjectImport = async (req, res, next) => {
  try {
    const input = buildIngestInput(req);
    if (!input) {
      return next({ statusCode: 400, message: 'Provide a file, googleDocUrl, or html body', errors: [] });
    }

    const report = await runProjectImportPipeline(input);
    await recordImportJob({
      sourceType: report.sourceType,
      targetType: 'project',
      targetId: mongoose.Types.ObjectId.isValid(req.body?.projectId) ? req.body.projectId : null,
      status: 'previewed',
      report,
      actor: req.user?._id || null,
    });

    return res.status(200).json({ message: 'Import preview ready', data: report });
  } catch (error) {
    const { GENERIC_SERVER_MESSAGE, safeImportClientMessage, looksSensitive, redactForLog } = require('../utils/safeClientError');
    console.error('[cmsImportController] preview project import failed:', redactForLog(error));
    const raw = error?.message || '';
    if (/invalid|could not|no import source/i.test(raw) && !looksSensitive(raw)) {
      return next({
        statusCode: 400,
        message: safeImportClientMessage(error, 'Invalid request'),
        errors: [],
      });
    }
    return next({ statusCode: 500, message: GENERIC_SERVER_MESSAGE, errors: [] });
  }
};

/** POST /admin/import/project/apply — writes onto an existing project (fill-empty-only by default). */
const applyProjectImportController = async (req, res, next) => {
  try {
    const { parseImportApplyBody, CMS_HTML_MAX } = require('../utils/adminRequestValidation');
    const parsed = parseImportApplyBody(req.body, { kind: 'project' });
    if (!parsed.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: parsed.errors });
    }

    const projectId = parsed.value.projectId;
    let report = parsed.value.report;
    if (!report || typeof report !== 'object' || !report.fields) {
      const input = buildIngestInput({
        ...req,
        body: {
          ...req.body,
          html: parsed.value.html,
          googleDocUrl: parsed.value.googleDocUrl,
          url: parsed.value.googleDocUrl,
        },
      });
      if (!input) {
        return next({ statusCode: 400, message: 'Provide a previously generated report, or a file/googleDocUrl/html to re-run the pipeline', errors: [] });
      }
      if (typeof input.html === 'string' && input.html.length > CMS_HTML_MAX) {
        return next({ statusCode: 400, message: 'html payload is too large', errors: [] });
      }
      report = await runProjectImportPipeline(input);
    }

    const project = await Project.findById(projectId);
    if (!project) return next({ statusCode: 404, message: 'Project not found', errors: [] });

    const overwrite = parsed.value.overwrite;
    const fieldAllowlist = parsed.value.fieldAllowlist;
    const applied = applyProjectImport(project.toObject(), report, { overwrite, fieldAllowlist });

    project.detailSections = applied.detailSections;
    if (applied.masterPlan) project.masterPlan = applied.masterPlan;
    if (applied.heroTitle !== undefined) project.heroTitle = applied.heroTitle;
    if (applied.description !== undefined) project.description = applied.description;
    await project.save();
    const { changedFields } = applied;

    await recordImportJob({
      sourceType: report.sourceType || 'html',
      targetType: 'project',
      targetId: project._id,
      status: 'applied',
      report,
      changedFields,
      actor: req.user?._id || null,
    });

    return res.status(200).json({
      message: changedFields.length ? `Applied import to ${changedFields.length} section(s)` : 'No fields applied (all target sections already have content)',
      data: { project, changedFields },
    });
  } catch (error) {
    return next(error);
  }
};

/** POST /admin/import/blog — preview only, no write. Supports file or html (not googleDocUrl). */
const previewBlogImport = async (req, res, next) => {
  try {
    const input = buildIngestInput(req);
    if (!input) {
      return next({ statusCode: 400, message: 'Provide a file or html body', errors: [] });
    }
    if (input.googleDocUrl) {
      return next({ statusCode: 400, message: 'Blog import does not support googleDocUrl yet — export the doc as HTML/DOCX and upload it as a file', errors: [] });
    }

    const report = await runBlogImportPipeline(input);
    await recordImportJob({
      sourceType: report.sourceType,
      targetType: 'blog',
      targetId: mongoose.Types.ObjectId.isValid(req.body?.blogId) ? req.body.blogId : null,
      status: 'previewed',
      report,
      actor: req.user?._id || null,
    });

    return res.status(200).json({ message: 'Import preview ready', data: report });
  } catch (error) {
    const { GENERIC_SERVER_MESSAGE, safeImportClientMessage, looksSensitive, redactForLog } = require('../utils/safeClientError');
    console.error('[cmsImportController] preview blog import failed:', redactForLog(error));
    const raw = error?.message || '';
    if (/invalid|could not|no import source/i.test(raw) && !looksSensitive(raw)) {
      return next({
        statusCode: 400,
        message: safeImportClientMessage(error, 'Invalid request'),
        errors: [],
      });
    }
    return next({ statusCode: 500, message: GENERIC_SERVER_MESSAGE, errors: [] });
  }
};

/** POST /admin/import/blog/apply — writes onto an existing blog post, or returns a draft payload when blogId is omitted. */
const applyBlogImportController = async (req, res, next) => {
  try {
    const { parseImportApplyBody, CMS_HTML_MAX } = require('../utils/adminRequestValidation');
    const parsed = parseImportApplyBody(req.body, { kind: 'blog' });
    if (!parsed.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: parsed.errors });
    }

    let report = parsed.value.report;
    if (!report || typeof report !== 'object' || !report.fields) {
      const input = buildIngestInput({
        ...req,
        body: {
          ...req.body,
          html: parsed.value.html,
        },
      });
      if (!input) {
        return next({ statusCode: 400, message: 'Provide a previously generated report, or a file/html to re-run the pipeline', errors: [] });
      }
      if (typeof input.html === 'string' && input.html.length > CMS_HTML_MAX) {
        return next({ statusCode: 400, message: 'html payload is too large', errors: [] });
      }
      report = await runBlogImportPipeline(input);
    }

    const overwrite = parsed.value.overwrite;
    const fieldAllowlist = parsed.value.fieldAllowlist;
    const blogId = parsed.value.blogId;

    if (blogId) {
      const post = await BlogPost.findById(blogId);
      if (!post) return next({ statusCode: 404, message: 'Blog post not found', errors: [] });

      const { post: nextFields, changedFields } = applyBlogImport(post.toObject(), report, { overwrite, fieldAllowlist });
      Object.assign(post, nextFields);
      await post.save();

      await recordImportJob({
        sourceType: report.sourceType || 'html',
        targetType: 'blog',
        targetId: post._id,
        status: 'applied',
        report,
        changedFields,
        actor: req.user?._id || null,
      });

      return res.status(200).json({
        message: changedFields.length ? `Applied import to ${changedFields.length} field(s)` : 'No fields applied',
        data: { post, changedFields },
      });
    }

    // No target post yet — return a fill-empty draft payload the admin UI can review before creating.
    const { post: draftPost, changedFields } = applyBlogImport({}, report, { overwrite: true, fieldAllowlist });
    await recordImportJob({
      sourceType: report.sourceType || 'html',
      targetType: 'blog',
      targetId: null,
      status: 'applied',
      report,
      changedFields,
      actor: req.user?._id || null,
      note: 'Draft-only apply (no blogId provided)',
    });

    return res.status(200).json({ message: 'Draft fields ready', data: { post: draftPost, changedFields } });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  previewProjectImport,
  applyProjectImport: applyProjectImportController,
  previewBlogImport,
  applyBlogImport: applyBlogImportController,
};
