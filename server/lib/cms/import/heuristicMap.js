/**
 * Map extracted document structure (headings/paragraphs/lists/tables) to CMS field ids
 * using synonym matching, each with a 0-100 confidence score. Sections that Claude
 * later assists on are those below claudeAssist.CONFIDENCE_THRESHOLD.
 */

const { matchProjectField, matchBlogField } = require('../importSynonyms');
const { groupBySections } = require('./structureExtract');

const sectionText = (section) => {
  const parts = [];
  (section.nodes || []).forEach((node) => {
    if (node.type === 'paragraph') parts.push(node.text);
    else if (node.type === 'list') parts.push(node.items.map((i) => `• ${i}`).join('\n'));
    else if (node.type === 'table') parts.push(node.rows.map((r) => r.join(' | ')).join('\n'));
  });
  return parts.join('\n\n').trim();
};

const confidenceForSection = (section, body) => {
  let score = 55; // heading matched a known synonym
  if (body.length > 40) score += 15;
  if (body.length > 200) score += 10;
  if ((section.nodes || []).some((n) => n.type === 'list')) score += 5;
  if ((section.nodes || []).some((n) => n.type === 'table')) score += 5;
  return Math.min(95, score);
};

/**
 * @param {Array<object>} nodes - output of structureExtract.extractStructure
 * @returns {{ fields: Record<string, {value: object, confidence: number, source: string}>, unmatchedSections: Array<{heading: string, body: string}> }}
 */
const heuristicMapProject = (nodes) => {
  const sections = groupBySections(nodes);
  const fields = {};
  const unmatchedSections = [];

  for (const section of sections) {
    const fieldId = matchProjectField(section.heading);
    const body = sectionText(section);
    if (!fieldId) {
      if (section.heading || body) unmatchedSections.push({ heading: section.heading, body });
      continue;
    }
    const confidence = confidenceForSection(section, body);
    const entry = {
      value: {
        title: section.heading,
        body,
        lists: (section.nodes || []).filter((n) => n.type === 'list').map((n) => n.items),
        tables: (section.nodes || []).filter((n) => n.type === 'table').map((n) => n.rows),
      },
      confidence,
      source: 'heuristic',
    };
    if (!fields[fieldId] || fields[fieldId].confidence < confidence) {
      fields[fieldId] = entry;
    }
  }

  return { fields, unmatchedSections };
};

/**
 * @param {Array<object>} nodes - output of structureExtract.extractStructure
 * @returns {{ fields: Record<string, {value: object, confidence: number, source: string}>, unmatchedSections: Array<{heading: string, body: string}> }}
 */
const heuristicMapBlog = (nodes) => {
  const sections = groupBySections(nodes);
  const fields = {};
  const unmatchedSections = [];
  const bodyParts = [];

  for (const section of sections) {
    const fieldId = matchBlogField(section.heading);
    const body = sectionText(section);
    if (section.heading) bodyParts.push(`## ${section.heading}\n\n${body}`.trim());
    else if (body) bodyParts.push(body);

    if (!fieldId) {
      if (section.heading || body) unmatchedSections.push({ heading: section.heading, body });
      continue;
    }
    const confidence = confidenceForSection(section, body);
    if (!fields[fieldId] || fields[fieldId].confidence < confidence) {
      fields[fieldId] = { value: { title: section.heading, body }, confidence, source: 'heuristic' };
    }
  }

  // Blogs always get a full body fallback assembled from all sections (headings kept as ##).
  if (!fields.content) {
    const combined = bodyParts.join('\n\n').trim();
    if (combined) fields.content = { value: { title: '', body: combined }, confidence: 60, source: 'heuristic' };
  }

  return { fields, unmatchedSections };
};

module.exports = {
  heuristicMapProject,
  heuristicMapBlog,
  sectionText,
};
