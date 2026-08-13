/**
 * Claude-backed structured extract for Propz project write-ups (Google Doc / DOCX text).
 * Never invents facts — only fields present in the supplied text.
 * Uses ANTHROPIC_API_KEY + ANTHROPIC_MODEL (same as brochure extract).
 */

const { sanitizeSlugPart, shortNameFromSeoTitle } = require('./parseGoogleDocWriteup');

const MAX_INPUT_CHARS = 90000;
const CLAUDE_TIMEOUT_MS = 90000;

const extractJsonObject = (text = '') => {
  if (!text || typeof text !== 'string') return null;

  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    try {
      return JSON.parse(fencedMatch[1].trim());
    } catch (_e) {
      // fall through
    }
  }

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) return null;

  try {
    return JSON.parse(text.slice(firstBrace, lastBrace + 1));
  } catch (_e) {
    return null;
  }
};

const toArray = (value) => {
  if (Array.isArray(value)) return value.map(String).map((s) => s.trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
};

const str = (v) => (typeof v === 'string' ? v.trim() : '');

const sectionFields = (raw = {}) => ({
  title: str(raw.title) || undefined,
  lead: str(raw.lead) || undefined,
  body: str(raw.body) || undefined,
  intro: str(raw.intro) || undefined,
});

const hasSectionContent = (sec) =>
  Boolean(sec && (sec.title || sec.lead || sec.body || sec.intro));

const WRITEUP_EXTRACT_PROMPT = `You are an expert real-estate content extractor for Propz Realty project write-ups.
Read the write-up text below (from a Google Doc or Word export of the Propz template).
Return ONLY valid JSON with no extra text or markdown. Use this exact shape:

{
  "name": "short project brand name only (e.g. Lodha Luxe)",
  "developer": "developer or builder name",
  "location": "full address or locality string",
  "area": "locality or micro-market only (e.g. Sadahalli)",
  "type": "apartment or villa or plot",
  "status": "Ready to Move or Under Construction or New Launch or Upcoming",
  "priceRange": "e.g. ₹3.10 Cr onwards",
  "pricePerSqft": "e.g. ₹8500/sq.ft if stated",
  "sizes": "configurations e.g. 3, 3.5 & 4 BHK",
  "units": "estate size / unit count blurb if stated",
  "possession": "expected possession if stated",
  "rera": "RERA number if stated",
  "slug": "url slug path segment only, lowercase hyphenated",
  "publicDisplayName": "short card label (usually same as name)",
  "heroTitle": "long hero / H1 style title if present in doc",
  "seoTitle": "Meta Title from the doc (or best title line)",
  "seoDescription": "Meta Description from the doc",
  "seoKeywords": ["keyword phrases from Keyword list or bold phrases"],
  "description": "2-4 sentence project description / about lead usable as listing description",
  "amenities": ["short amenity chip labels only, e.g. Swimming Pool", "Gymnasium"],
  "unitConfigs": [
    {"type": "3 BHK", "size": "1850 sq.ft", "price": "₹3.10 Cr"}
  ],
  "detailSections": {
    "about": {"title": "", "lead": "", "body": ""},
    "unitConfiguration": {"title": "", "lead": "", "body": ""},
    "location": {"title": "", "lead": "", "body": ""},
    "amenities": {"title": "", "lead": "", "body": ""},
    "developer": {"title": "", "body": ""},
    "faq": {"intro": ""},
    "expertOpinion": {"title": "", "body": ""}
  },
  "faqs": [{"question": "...", "answer": "..."}]
}

Rules:
- Use ONLY facts present in the text. Never invent prices, RERA, amenities, BHKs, dates, or claims.
- For any field not found, use "" for strings and [] for arrays. Omit invented section text.
- unitConfigs: one entry per distinct configuration with type/size/price as written. If no pricing table, return [].
- amenities: short chip labels (not long paragraphs). Prefer explicit amenity lists; if only prose, extract clear named amenities only.
- detailSections: copy narrative from matching sections; preserve important numbers and names; body may use markdown **bold** where the source emphasizes.
- faqs: only Q/A pairs that appear in the doc (add-on FAQs). Do not invent FAQs.
- slug: from "Slug url" / URL path if present; otherwise derive from project name + locality using hyphens only.
- type must be one of: apartment, villa, plot. status must be one of the four listed values when inferable; else "".
`;

const truncateForClaude = (text) => {
  const raw = String(text || '').trim();
  if (raw.length <= MAX_INPUT_CHARS) return raw;
  // Prefer keeping head (meta/slug) + tail (FAQs often at end)
  const head = Math.floor(MAX_INPUT_CHARS * 0.7);
  const tail = MAX_INPUT_CHARS - head - 80;
  return `${raw.slice(0, head)}\n\n[...truncated for length...]\n\n${raw.slice(-tail)}`;
};

/**
 * @param {object} raw
 * @returns {object}
 */
const normalizeWriteupExtract = (raw = {}) => {
  const validTypes = ['apartment', 'villa', 'plot'];
  const validStatuses = ['Ready to Move', 'Under Construction', 'New Launch', 'Upcoming'];

  const seoTitle = str(raw.seoTitle).slice(0, 200);
  const name =
    str(raw.name) ||
    shortNameFromSeoTitle(seoTitle) ||
    '';
  const slugRaw = str(raw.slug).replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+|\/+$/g, '');
  const slugParts = slugRaw.split('/').filter(Boolean);
  const slug = sanitizeSlugPart(slugParts[slugParts.length - 1] || slugRaw);

  const unitConfigs = Array.isArray(raw.unitConfigs)
    ? raw.unitConfigs
        .map((c) => ({
          type: str(c?.type || c?.bhk || c?.config),
          size: str(c?.size || c?.area || c?.sqft),
          price: str(c?.price || c?.cost),
        }))
        .filter((c) => c.type || c.size || c.price)
    : [];

  const faqs = Array.isArray(raw.faqs)
    ? raw.faqs
        .map((row) => ({
          question: str(row?.question).replace(/^(?:FAQ\s*)?\d+[.:]\s*/i, ''),
          answer: str(row?.answer),
        }))
        .filter((row) => row.question && row.answer)
    : [];

  const ds = raw.detailSections && typeof raw.detailSections === 'object' ? raw.detailSections : {};

  const type = validTypes.includes(raw.type) ? raw.type : str(raw.type) ? 'apartment' : '';
  const status = validStatuses.includes(raw.status) ? raw.status : '';

  return {
    name: name || undefined,
    developer: str(raw.developer) || undefined,
    builder: str(raw.developer) || undefined,
    location: str(raw.location) || undefined,
    area: str(raw.area) || undefined,
    type: type || undefined,
    status: status || undefined,
    priceRange: str(raw.priceRange) || undefined,
    price: str(raw.priceRange) || undefined,
    pricePerSqft: str(raw.pricePerSqft) || undefined,
    sizes: str(raw.sizes) || undefined,
    units: str(raw.units) || undefined,
    possession: str(raw.possession) || undefined,
    rera: str(raw.rera) || undefined,
    slug: slug || undefined,
    publicDisplayName: str(raw.publicDisplayName) || name || undefined,
    heroTitle: str(raw.heroTitle) || undefined,
    seoTitle: seoTitle || undefined,
    seoDescription: str(raw.seoDescription).slice(0, 500) || undefined,
    seoKeywords: toArray(raw.seoKeywords).slice(0, 16),
    description: str(raw.description) || undefined,
    amenities: toArray(raw.amenities).slice(0, 60),
    unitConfigs,
    detailSections: {
      about: sectionFields(ds.about),
      unitConfiguration: sectionFields(ds.unitConfiguration),
      location: sectionFields(ds.location),
      amenities: sectionFields(ds.amenities),
      developer: sectionFields(ds.developer),
      faq: sectionFields(ds.faq),
      expertOpinion: sectionFields(ds.expertOpinion),
    },
    faqs,
  };
};

/**
 * Call Claude to extract structured write-up fields from plain/markdown text.
 * @param {string} writeupText
 * @returns {Promise<{ ok: true, data: object } | { ok: false, error: string }>}
 */
async function extractWriteupWithClaude(writeupText) {
  const apiKey = String(process.env.ANTHROPIC_API_KEY || '').trim();
  if (!apiKey) {
    return { ok: false, error: 'ANTHROPIC_API_KEY is not configured on the server' };
  }

  const text = truncateForClaude(writeupText);
  if (!text) {
    return { ok: false, error: 'No write-up text to extract' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CLAUDE_TIMEOUT_MS);

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5-20250929',
        max_tokens: 8192,
        temperature: 0,
        messages: [
          {
            role: 'user',
            content: `${WRITEUP_EXTRACT_PROMPT}\n\nWRITE-UP TEXT:\n"""\n${text}\n"""`,
          },
        ],
      }),
      signal: controller.signal,
    });

    const raw = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        error: raw?.error?.message || `Claude API request failed (HTTP ${response.status})`,
      };
    }

    const responseText = Array.isArray(raw?.content)
      ? raw.content.filter((p) => p && p.type === 'text').map((p) => p.text).join('\n')
      : '';

    const parsed = extractJsonObject(responseText);
    if (!parsed) {
      return { ok: false, error: 'Claude returned unparseable JSON for the write-up' };
    }

    return { ok: true, data: normalizeWriteupExtract(parsed) };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { ok: false, error: 'Claude write-up extract timed out' };
    }
    return { ok: false, error: err?.message || 'Claude write-up extract failed' };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Merge heuristic parser output with Claude extract.
 * Claude wins for non-empty scalars / amenities / unitConfigs;
 * section fields fill from Claude when present, else parser;
 * FAQs: prefer Claude if non-empty, else parser.
 * @param {object} parserData
 * @param {object|null} claudeData
 * @param {{ aiUsed?: boolean, aiError?: string }} metaIn
 */
function mergeParserAndClaude(parserData = {}, claudeData = null, metaIn = {}) {
  const warnings = [];
  const aiUsed = Boolean(metaIn.aiUsed && claudeData);
  if (!aiUsed) {
    warnings.push(
      metaIn.aiError ||
        'Claude not used — SEO/sections from template parser only; unit pricing cards and amenity chips may be empty.',
    );
  }

  const pickStr = (claudeVal, parserVal) => {
    const c = str(claudeVal);
    if (c) return c;
    const p = str(parserVal);
    return p || undefined;
  };

  const mergeSection = (parserSec = {}, claudeSec = {}) => {
    const out = {
      title: pickStr(claudeSec.title, parserSec.title),
      lead: pickStr(claudeSec.lead, parserSec.lead),
      body: pickStr(claudeSec.body, parserSec.body),
      intro: pickStr(claudeSec.intro, parserSec.intro),
    };
    return hasSectionContent(out) ? out : undefined;
  };

  const pSec = parserData.detailSections || {};
  const cSec = (claudeData && claudeData.detailSections) || {};

  const amenities =
    Array.isArray(claudeData?.amenities) && claudeData.amenities.length
      ? claudeData.amenities
      : Array.isArray(parserData.amenities) && parserData.amenities.length
        ? parserData.amenities
        : [];

  const unitConfigs =
    Array.isArray(claudeData?.unitConfigs) && claudeData.unitConfigs.length
      ? claudeData.unitConfigs
      : Array.isArray(parserData.unitConfigs) && parserData.unitConfigs.length
        ? parserData.unitConfigs
        : [];

  const faqs =
    Array.isArray(claudeData?.faqs) && claudeData.faqs.length
      ? claudeData.faqs
      : Array.isArray(parserData.faqs)
        ? parserData.faqs
        : [];

  const seoKeywords =
    Array.isArray(claudeData?.seoKeywords) && claudeData.seoKeywords.length
      ? claudeData.seoKeywords
      : Array.isArray(parserData.seoKeywords)
        ? parserData.seoKeywords
        : [];

  if (aiUsed && !unitConfigs.length) {
    warnings.push('No unit pricing cards found in the write-up — add unit configs manually if needed.');
  }
  if (aiUsed && !amenities.length) {
    warnings.push('No amenity chips extracted — amenities section copy may still be filled.');
  }

  const data = {
    ...parserData,
    name: pickStr(claudeData?.name, parserData.name),
    developer: pickStr(claudeData?.developer, parserData.developer),
    builder: pickStr(claudeData?.builder || claudeData?.developer, parserData.builder || parserData.developer),
    location: pickStr(claudeData?.location, parserData.location),
    area: pickStr(claudeData?.area, parserData.area),
    type: pickStr(claudeData?.type, parserData.type),
    status: pickStr(claudeData?.status, parserData.status),
    priceRange: pickStr(claudeData?.priceRange, parserData.priceRange),
    price: pickStr(claudeData?.price || claudeData?.priceRange, parserData.price || parserData.priceRange),
    pricePerSqft: pickStr(claudeData?.pricePerSqft, parserData.pricePerSqft),
    sizes: pickStr(claudeData?.sizes, parserData.sizes),
    units: pickStr(claudeData?.units, parserData.units),
    possession: pickStr(claudeData?.possession, parserData.possession),
    rera: pickStr(claudeData?.rera, parserData.rera),
    slug: pickStr(claudeData?.slug, parserData.slug),
    slugUrl: parserData.slugUrl,
    publicDisplayName: pickStr(claudeData?.publicDisplayName, parserData.publicDisplayName),
    heroTitle: pickStr(claudeData?.heroTitle, parserData.heroTitle),
    seoTitle: pickStr(claudeData?.seoTitle, parserData.seoTitle),
    seoDescription: pickStr(claudeData?.seoDescription, parserData.seoDescription),
    seoKeywords,
    description: pickStr(claudeData?.description, parserData.description),
    amenities,
    unitConfigs,
    detailSections: {
      about: mergeSection(pSec.about, cSec.about),
      unitConfiguration: mergeSection(pSec.unitConfiguration, cSec.unitConfiguration),
      location: mergeSection(pSec.location, cSec.location),
      amenities: mergeSection(pSec.amenities, cSec.amenities),
      developer: mergeSection(pSec.developer, cSec.developer),
      faq: mergeSection(pSec.faq, cSec.faq),
      expertOpinion: mergeSection(pSec.expertOpinion, cSec.expertOpinion),
    },
    faqs,
  };

  // Drop undefined detail section keys that are empty
  Object.keys(data.detailSections).forEach((key) => {
    if (!data.detailSections[key]) delete data.detailSections[key];
  });

  return {
    data,
    meta: {
      aiUsed,
      aiError: metaIn.aiError || undefined,
      warnings,
    },
  };
}

module.exports = {
  extractWriteupWithClaude,
  normalizeWriteupExtract,
  mergeParserAndClaude,
  WRITEUP_EXTRACT_PROMPT,
};
