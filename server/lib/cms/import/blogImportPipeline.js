/**
 * Hybrid blog import pipeline: ingest (HTML / DOCX) → heuristic section mapping →
 * Claude fallback for low-confidence slices → ImportReport shaped for BlogPost fields
 * (title, excerpt, slug, seo, content). Read-only; applyBlogImport() does the write step.
 */

const mammoth = require('mammoth');
const { extractStructure } = require('./structureExtract');
const { heuristicMapBlog } = require('./heuristicMap');
const { applyClaudeAssist } = require('./claudeAssist');

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const docxToHtml = async (buffer) => {
  const result = await mammoth.convertToHtml({ buffer });
  return result.value;
};

/**
 * @param {{ html?: string, buffer?: Buffer, mimetype?: string, filename?: string }} input
 */
const ingestToHtml = async (input = {}) => {
  if (input.html) return String(input.html);
  if (input.buffer) {
    const isDocx = input.mimetype === DOCX_MIME || /\.docx$/i.test(input.filename || '');
    if (isDocx) return docxToHtml(input.buffer);
    return input.buffer.toString('utf8');
  }
  throw new Error('No import source provided (html or file required)');
};

const slugify = (value = '') =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const deriveTitleFromNodes = (nodes) => {
  const firstHeading = (nodes || []).find((n) => n.type === 'heading');
  return firstHeading ? firstHeading.text : '';
};

const deriveExcerpt = (nodes) => {
  const firstParagraph = (nodes || []).find((n) => n.type === 'paragraph');
  return firstParagraph ? firstParagraph.text.slice(0, 300) : '';
};

const computeOverallConfidence = (fields) => {
  const entries = Object.values(fields);
  if (!entries.length) return 0;
  return Math.round(entries.reduce((acc, e) => acc + (e?.confidence ?? 0), 0) / entries.length);
};

/**
 * @param {{ html?: string, buffer?: Buffer, mimetype?: string, filename?: string }} input
 * @returns {Promise<{ fields: object, overallConfidence: number, aiAssisted: boolean, warnings: string[], missing: string[], sourceType: string }>}
 */
const runBlogImportPipeline = async (input = {}) => {
  const html = await ingestToHtml(input);
  const nodes = extractStructure(html);
  const { fields: heuristicFields, unmatchedSections } = heuristicMapBlog(nodes);
  const { fields, aiAssisted } = await applyClaudeAssist(heuristicFields, unmatchedSections);

  if (!fields.title) {
    const title = deriveTitleFromNodes(nodes);
    if (title) fields.title = { value: { title, body: title }, confidence: 60, source: 'heuristic' };
  }
  if (!fields.excerpt) {
    const excerpt = deriveExcerpt(nodes);
    if (excerpt) fields.excerpt = { value: { title: '', body: excerpt }, confidence: 55, source: 'heuristic' };
  }
  if (!fields.slug && fields.title?.value?.title) {
    fields.slug = {
      value: { title: '', body: slugify(fields.title.value.title) },
      confidence: 55,
      source: 'heuristic',
    };
  }

  const warnings = Object.entries(fields)
    .filter(([, entry]) => (entry?.confidence ?? 0) < 75)
    .map(([fieldId, entry]) => `Low confidence (${entry.confidence}) for "${fieldId}" — please review before applying.`);

  const missing = ['title', 'excerpt', 'content'].filter((fieldId) => !fields[fieldId]);

  return {
    fields,
    overallConfidence: computeOverallConfidence(fields),
    aiAssisted,
    warnings,
    missing,
    sourceType: input.buffer ? 'file' : 'html',
  };
};

const FIELD_TO_BLOG_FIELD = {
  title: 'title',
  excerpt: 'excerpt',
  slug: 'slug',
  content: 'content',
};

/**
 * Apply a blog ImportReport onto a post payload with a fill-empty-only policy by default.
 * @param {object} post - existing post fields (or {} for a new draft)
 * @param {{ fields: object }} report
 * @param {{ overwrite?: boolean, fieldAllowlist?: string[] }} [options]
 * @returns {{ post: object, changedFields: string[] }}
 */
const applyBlogImport = (post = {}, report, options = {}) => {
  const { overwrite = false, fieldAllowlist } = options;
  const allow = Array.isArray(fieldAllowlist) && fieldAllowlist.length ? new Set(fieldAllowlist) : null;
  const next = { ...post };
  const changedFields = [];

  for (const [fieldId, entry] of Object.entries(report?.fields || {})) {
    if (allow && !allow.has(fieldId)) continue;
    const blogField = FIELD_TO_BLOG_FIELD[fieldId];
    if (!blogField) continue;
    const existing = String(next[blogField] || '').trim();
    if (!overwrite && existing) continue;
    const value = entry?.value?.body || entry?.value?.title || '';
    if (!String(value).trim()) continue;
    next[blogField] = blogField === 'slug' ? slugify(value) : value;
    changedFields.push(blogField);
  }

  if (report?.fields?.seo) {
    const seoBody = report.fields.seo.value?.body || '';
    if (seoBody && (overwrite || !String(next.seoDescription || '').trim())) {
      next.seoDescription = seoBody.slice(0, 320);
      changedFields.push('seoDescription');
    }
  }

  return { post: next, changedFields };
};

module.exports = {
  ingestToHtml,
  runBlogImportPipeline,
  applyBlogImport,
  FIELD_TO_BLOG_FIELD,
};
