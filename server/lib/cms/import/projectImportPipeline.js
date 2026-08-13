/**
 * Hybrid project import pipeline: ingest (HTML / DOCX / Google Doc URL) → heuristic
 * section mapping → Claude fallback for low-confidence slices → ImportReport.
 * Read-only — never writes to Mongo. See applyProjectImport.js for the write step.
 */

const mammoth = require('mammoth');
const { extractStructure } = require('./structureExtract');
const { heuristicMapProject } = require('./heuristicMap');
const { applyClaudeAssist, CONFIDENCE_THRESHOLD } = require('./claudeAssist');

const REQUIRED_FIELDS = ['about', 'amenities', 'location', 'floorPlans'];

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/**
 * @param {Buffer} buffer
 */
const docxToHtml = async (buffer) => {
  const result = await mammoth.convertToHtml({ buffer });
  return result.value;
};

/**
 * @param {string} url - Google Doc share URL or generic public doc URL
 */
const fetchDocHtml = async (url) => {
  const { extractGoogleDocId, fetchGoogleDocHtml } = require('../../parseGoogleDocWriteup');
  const docId = extractGoogleDocId(url);
  if (docId) return fetchGoogleDocHtml(docId);

  const res = await fetch(url, { headers: { 'User-Agent': 'PropzAdmin/1.0' }, redirect: 'follow' });
  if (!res.ok) throw new Error(`Could not fetch document (HTTP ${res.status})`);
  return res.text();
};

/**
 * Normalize any supported input source into an HTML string.
 * @param {{ html?: string, buffer?: Buffer, mimetype?: string, filename?: string, googleDocUrl?: string }} input
 */
const ingestToHtml = async (input = {}) => {
  if (input.html) return String(input.html);
  if (input.googleDocUrl) return fetchDocHtml(input.googleDocUrl);
  if (input.buffer) {
    const isDocx = input.mimetype === DOCX_MIME || /\.docx$/i.test(input.filename || '');
    if (isDocx) return docxToHtml(input.buffer);
    // .html/.htm/.txt uploads — treat as raw markup/text.
    return input.buffer.toString('utf8');
  }
  throw new Error('No import source provided (html, file, or googleDocUrl required)');
};

const buildWarnings = (fields) => {
  const warnings = [];
  for (const [fieldId, entry] of Object.entries(fields)) {
    if ((entry?.confidence ?? 0) < CONFIDENCE_THRESHOLD) {
      warnings.push(`Low confidence (${entry.confidence}) for "${fieldId}" — please review before applying.`);
    }
  }
  return warnings;
};

const buildMissing = (fields) => REQUIRED_FIELDS.filter((fieldId) => !fields[fieldId]);

const computeOverallConfidence = (fields) => {
  const entries = Object.values(fields);
  if (!entries.length) return 0;
  const sum = entries.reduce((acc, entry) => acc + (entry?.confidence ?? 0), 0);
  return Math.round(sum / entries.length);
};

/**
 * @param {{ html?: string, buffer?: Buffer, mimetype?: string, filename?: string, googleDocUrl?: string }} input
 * @returns {Promise<{ fields: object, overallConfidence: number, aiAssisted: boolean, warnings: string[], missing: string[], sourceType: string, unmatchedSections: Array }>}
 */
const runProjectImportPipeline = async (input = {}) => {
  const html = await ingestToHtml(input);
  const nodes = extractStructure(html);
  const { fields: heuristicFields, unmatchedSections } = heuristicMapProject(nodes);
  const { fields, aiAssisted } = await applyClaudeAssist(heuristicFields, unmatchedSections);

  return {
    fields,
    overallConfidence: computeOverallConfidence(fields),
    aiAssisted,
    warnings: buildWarnings(fields),
    missing: buildMissing(fields),
    sourceType: input.googleDocUrl ? 'googleDoc' : input.buffer ? 'file' : 'html',
    unmatchedSections,
  };
};

module.exports = {
  ingestToHtml,
  runProjectImportPipeline,
  REQUIRED_FIELDS,
};
