/**
 * Synonym maps for mapping imported document section headings to CMS field ids.
 * Used by heuristicMap.js to classify structure extracted from HTML/DOCX imports.
 * Additive — extend the regex lists as new source documents surface new phrasing.
 */

const PROJECT_FIELD_SYNONYMS = {
  about: [
    /^about\b/i,
    /^overview\b/i,
    /^introduction\b/i,
    /^project\s+details?\b/i,
    /^project\s+overview\b/i,
  ],
  whyChoose: [
    /^why\s+(choose|buy|invest\s+in)\b/i,
    /^key\s+reasons\b/i,
    /^reasons\s+to\s+(buy|choose|invest)\b/i,
    /^top\s+highlights?\b/i,
  ],
  amenities: [
    /^amenities\b/i,
    /amenities\s*(&|and)\s*lifestyle/i,
    /^facilities\b/i,
    /^lifestyle\s+amenities\b/i,
    /^world[- ]class\s+amenities\b/i,
  ],
  location: [
    /^locations?\b/i,
    /location\s*(&|and)\s*(neighbourhood|neighborhood|connectivity)/i,
    /^connectivity\b/i,
    /^neighbourhood\b/i,
    /^neighborhood\b/i,
    /^location\s+advantages?\b/i,
  ],
  faq: [
    /^faqs?\b/i,
    /frequently\s+asked\s+questions/i,
    /^questions?\s+(&|and)\s+answers?\b/i,
  ],
  masterPlan: [
    /^master\s*plan\b/i,
    /^site\s*plan\b/i,
    /^layout\s*plan\b/i,
  ],
  floorPlans: [
    /^floor\s*plans?\b/i,
    /pricing\s*(&|and)\s*(units?|plans?)/i,
    /^unit\s*configurations?\b/i,
    /^plans?\s+(&|and)\s+pricing\b/i,
    /^price\s*list\b/i,
    /^pricing\b/i,
  ],
  highlights: [
    /^(quick\s+)?(project\s+)?highlights?\b/i,
    /^key\s+facts\b/i,
    /^project\s+snapshot\b/i,
    /^at\s+a\s+glance\b/i,
  ],
  developer: [
    /^about\s+(the\s+)?developer\b/i,
    /^developer\s+profile\b/i,
    /^about\s+builder\b/i,
    /^builder\s+profile\b/i,
    /^about\s+[\w\s.'&-]{2,60}\s+(developers?|group|builders?)\b/i,
  ],
  expertOpinion: [
    /^expert\s+opinion\b/i,
    /^our\s+(take|view|opinion)\b/i,
    /^propz\s+(view|opinion)\b/i,
  ],
  gallery: [
    /^gallery\b/i,
    /^images?\b/i,
    /^photos?\b/i,
  ],
  video: [
    /^videos?\b/i,
    /^virtual\s+tour\b/i,
    /^walkthrough\b/i,
  ],
  similarProjects: [
    /^similar\s+projects?\b/i,
    /^related\s+projects?\b/i,
    /^you\s+may\s+also\s+like\b/i,
  ],
  unitConfigs: [
    /^unit\s+configurations?\b/i,
    /^configurations?\s+(&|and)\s+sizes?\b/i,
  ],
  seo: [
    /^seo\b/i,
    /^meta\s+(title|description)\b/i,
    /^slug\b/i,
  ],
};

const BLOG_FIELD_SYNONYMS = {
  title: [/^title\b/i, /^headline\b/i],
  excerpt: [/^excerpts?\b/i, /^summary\b/i, /^short\s+description\b/i],
  slug: [/^slug\b/i, /^url\s+slug\b/i],
  seo: [/^seo\b/i, /^meta\s+(title|description)\b/i],
  content: [/^content\b/i, /^body\b/i, /^article\b/i],
};

/**
 * @param {string} text - heading text to classify
 * @param {Record<string, RegExp[]>} synonymMap
 * @returns {string|null} matched field id, or null when no synonym matches
 */
const matchSynonym = (text, synonymMap) => {
  const plain = String(text || '').trim();
  if (!plain) return null;
  for (const [fieldId, patterns] of Object.entries(synonymMap)) {
    if (patterns.some((re) => re.test(plain))) return fieldId;
  }
  return null;
};

const matchProjectField = (headingText) => matchSynonym(headingText, PROJECT_FIELD_SYNONYMS);
const matchBlogField = (headingText) => matchSynonym(headingText, BLOG_FIELD_SYNONYMS);

module.exports = {
  PROJECT_FIELD_SYNONYMS,
  BLOG_FIELD_SYNONYMS,
  matchSynonym,
  matchProjectField,
  matchBlogField,
};
