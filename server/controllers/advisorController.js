const { Anthropic } = require('@anthropic-ai/sdk');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const {
  parseAdvisorChatBody,
  pickAdvisorProjectFields,
  ADVISOR_LIMITS,
} = require('../utils/requestValidation');

const MAX_DESCRIPTION = 6000;

/**
 * Strip link-heavy / binary fields; keep text facts for grounded answers.
 * Kept for tests / legacy callers — prefer pickAdvisorProjectFields from DB docs.
 */
function sanitizeProjectForAdvisor(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const p = { ...raw };
  delete p.brochureUrl;
  delete p.virtualTour;
  delete p.costSheetUrl;
  delete p.gallery;
  delete p.galleryAlts;
  delete p.images;
  delete p.image;
  delete p.favicon;
  delete p.seoKeywords;
  delete p.seoTitle;
  delete p.seoDescription;
  delete p.approvalRemarks;
  delete p.reviewedByAdmin;
  delete p.extractedRaw;
  delete p.submittedByDeveloper;
  if (typeof p.description === 'string' && p.description.length > MAX_DESCRIPTION) {
    p.description = `${p.description.slice(0, MAX_DESCRIPTION)}…`;
  }
  return p;
}

const SYSTEM_PROMPT_PREFIX = `You are Propz Realty's assistant for ONE real-estate project. You MUST answer ONLY using the PROJECT_DATA_JSON below.

Strict rules:
- Answer ONLY from PROJECT_DATA_JSON. If something is not there, reply exactly: "Information not available in the listing data."
- Never invent or guess prices, RERA numbers, possession dates, amenities, or unit details.
- Do NOT output URLs, links, or http(s) addresses. Do NOT say "visit", "check the website", "see the listing", or "go to".
- Do NOT mention other property portals, competitors, or external platforms.
- Do NOT tell the user to look up the project elsewhere; stay within the facts given.
- Keep answers concise, direct, plain text. Use short bullets when helpful.
- You may quote exact strings from the data (e.g. RERA registration text as stored).

PROJECT_DATA_JSON:
`;

async function loadProjectForAdvisor(projectId, reqUser) {
  const id = String(projectId || '').trim();
  const query = mongoose.Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { slug: id }] }
    : { slug: id };

  const project = await Project.findOne(query).lean();
  if (!project) return { ok: false, status: 404, message: 'Project not found' };

  const isAdmin = reqUser && reqUser.role === 'admin';
  if (!isAdmin && project.isPublished !== true) {
    return { ok: false, status: 404, message: 'Project not found' };
  }

  return { ok: true, project: pickAdvisorProjectFields(project) };
}

/**
 * POST /api/advisor/project-chat
 * Body: { projectId?: string, project?: { id|_id }, messages: { role, content }[] }
 *
 * Trust boundary: project facts are loaded from MongoDB. Client project JSON is
 * used only to discover an id (compatibility with existing frontend).
 */
async function projectChat(req, res) {
  const apiKey = String(process.env.ANTHROPIC_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(503).json({ message: 'Project assistant is not configured (missing ANTHROPIC_API_KEY).' });
  }

  const parsed = parseAdvisorChatBody(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ message: 'Validation failed', errors: parsed.errors });
  }

  const { projectId, messages } = parsed.value;
  const loaded = await loadProjectForAdvisor(projectId, req.user);
  if (!loaded.ok) {
    return res.status(loaded.status).json({ message: loaded.message });
  }

  const project = loaded.project;
  if (!String(project.name || project.title || '').trim()) {
    return res.status(400).json({ message: 'Project name required' });
  }

  let projectJson;
  try {
    projectJson = JSON.stringify(project);
  } catch {
    return res.status(400).json({ message: 'Project payload could not be serialized' });
  }

  if (projectJson.length > ADVISOR_LIMITS.maxProjectJson) {
    return res.status(400).json({ message: 'Project data is too large' });
  }

  // Model / tokens / system prompt are server-controlled only.
  const model = String(process.env.CLAUDE_MODEL || 'claude-3-5-haiku-20241022').trim();
  const maxTokens = Math.min(Math.max(Number(process.env.CLAUDE_MAX_TOKENS) || 1200, 256), 4096);

  const anthropic = new Anthropic({ apiKey });
  const system = `${SYSTEM_PROMPT_PREFIX}${projectJson}`;

  try {
    const response = await anthropic.messages.create({
      model,
      max_tokens: maxTokens,
      system,
      messages,
    });

    const block = response.content?.[0];
    const text = block && block.type === 'text' ? block.text : '';
    if (!text) {
      return res.status(502).json({ message: 'Empty response from assistant' });
    }
    return res.status(200).json({ text: text.trim() });
  } catch (err) {
    const msg = err && err.message ? String(err.message) : 'Assistant request failed';
    console.error('[advisor/project-chat]', msg.slice(0, 200));
    return res.status(502).json({ message: 'Assistant request failed' });
  }
}

module.exports = {
  projectChat,
  sanitizeProjectForAdvisor,
  loadProjectForAdvisor,
};
