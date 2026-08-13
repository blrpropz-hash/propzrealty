/**
 * Extract a lightweight structural representation from HTML: headings, paragraphs,
 * lists, and tables in document order. Shared input for heuristic and AI-assisted
 * field mapping across project/blog imports (Google Docs export, DOCX-via-mammoth, raw HTML).
 */

const decodeEntities = (text) =>
  String(text || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&#8377;/g, '₹')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));

const stripTags = (html) =>
  decodeEntities(String(html || '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

const extractListItems = (html) => {
  const items = [];
  const re = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let m = re.exec(html);
  while (m) {
    const text = stripTags(m[1]);
    if (text) items.push(text);
    m = re.exec(html);
  }
  return items;
};

const extractTableRows = (html) => {
  const rows = [];
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rm = rowRe.exec(html);
  while (rm) {
    const cells = [];
    const cellRe = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
    let cm = cellRe.exec(rm[1]);
    while (cm) {
      cells.push(stripTags(cm[1]));
      cm = cellRe.exec(rm[1]);
    }
    if (cells.length) rows.push(cells);
    rm = rowRe.exec(html);
  }
  return rows;
};

/**
 * @param {string} html
 * @returns {Array<object>} ordered structural nodes: heading | paragraph | list | table
 */
const extractStructure = (html) => {
  const source = String(html || '');
  if (!source.trim()) return [];

  const nodes = [];
  const re = /<(h[1-6]|p|ul|ol|table)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match = re.exec(source);
  while (match) {
    const tag = match[1].toLowerCase();
    const inner = match[2];

    if (/^h[1-6]$/.test(tag)) {
      const text = stripTags(inner);
      if (text) nodes.push({ type: 'heading', level: Number(tag[1]), text });
    } else if (tag === 'p') {
      const text = stripTags(inner);
      if (text) nodes.push({ type: 'paragraph', text });
    } else if (tag === 'ul' || tag === 'ol') {
      const items = extractListItems(inner);
      if (items.length) nodes.push({ type: 'list', ordered: tag === 'ol', items });
    } else if (tag === 'table') {
      const rows = extractTableRows(inner);
      if (rows.length) nodes.push({ type: 'table', rows });
    }
    match = re.exec(source);
  }

  return nodes;
};

/**
 * Group structure nodes into sections keyed by the preceding heading.
 * @param {Array<object>} nodes
 * @returns {Array<{ heading: string, headingLevel: number, nodes: Array<object> }>}
 */
const groupBySections = (nodes) => {
  const sections = [];
  let current = { heading: '', headingLevel: 0, nodes: [] };
  for (const node of nodes || []) {
    if (node.type === 'heading') {
      if (current.heading || current.nodes.length) sections.push(current);
      current = { heading: node.text, headingLevel: node.level, nodes: [] };
    } else {
      current.nodes.push(node);
    }
  }
  if (current.heading || current.nodes.length) sections.push(current);
  return sections;
};

module.exports = {
  stripTags,
  decodeEntities,
  extractStructure,
  groupBySections,
};
