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
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === 'string') return value.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
};

const str = (v) => (typeof v === 'string' ? v.trim() : '');

const normalizeExtracted = (raw) => {
  const validTypes = ['apartment', 'villa', 'plot'];
  const validStatuses = ['Ready to Move', 'Under Construction', 'New Launch', 'Upcoming'];

  return {
    name: str(raw.name),
    developer: str(raw.developer),
    location: str(raw.location),
    area: str(raw.area),
    type: validTypes.includes(raw.type) ? raw.type : 'apartment',
    status: validStatuses.includes(raw.status) ? raw.status : 'New Launch',
    priceRange: str(raw.priceRange),
    pricePerSqft: str(raw.pricePerSqft),
    sizes: str(raw.sizes),
    units: str(raw.units),
    possession: str(raw.possession),
    rera: str(raw.rera),
    phone: str(raw.phone),
    whatsapp: str(raw.whatsapp),
    description: str(raw.description),
    amenities: toArray(raw.amenities),
    unitConfigs: Array.isArray(raw.unitConfigs)
      ? raw.unitConfigs
          .map((c) => ({
            type: str(c.type || c.bhk || c.config),
            size: str(c.size || c.area || c.sqft),
            price: str(c.price || c.cost),
          }))
          .filter((c) => c.type || c.size || c.price)
      : [],
    seoTitle: str(raw.seoTitle).slice(0, 200),
    seoDescription: str(raw.seoDescription).slice(0, 500),
    seoKeywords: toArray(raw.seoKeywords).slice(0, 15),
  };
};

const EXTRACT_PROMPT = `You are an expert real estate data extractor.
Carefully read this property brochure and extract all available project details.
Return ONLY valid JSON with no extra text or markdown. Use this exact shape:

{
  "name": "project name",
  "developer": "developer or builder name",
  "location": "full address or locality, city",
  "area": "locality or micro-market name only (e.g. Whitefield)",
  "type": "apartment or villa or plot",
  "status": "Ready to Move or Under Construction or New Launch or Upcoming",
  "priceRange": "price range e.g. ₹1.2 Cr onwards or ₹80 L - ₹1.5 Cr",
  "pricePerSqft": "e.g. ₹8500/sq.ft",
  "sizes": "configurations e.g. 2, 3, 4 BHK",
  "units": "total unit count e.g. 500+ units",
  "possession": "expected possession e.g. December 2026",
  "rera": "RERA registration number if visible",
  "phone": "contact phone number if visible",
  "whatsapp": "WhatsApp number if visible",
  "description": "2-3 sentence engaging project description based on highlights",
  "amenities": ["Swimming Pool", "Gymnasium", "Clubhouse", "..."],
  "unitConfigs": [
    {"type": "2 BHK", "size": "1200 sq.ft", "price": "₹85 L"},
    {"type": "3 BHK", "size": "1600 sq.ft", "price": "₹1.2 Cr"}
  ],
  "seoTitle": "meta title ~50-60 chars for search results, based on project name + location",
  "seoDescription": "meta description ~140-160 chars, compelling summary for Google",
  "seoKeywords": ["bangalore apartments", "whitefield 3 bhk", "up to 10 relevant phrases"]
}

Rules:
- For any field not found, use "" for strings and [] for arrays.
- unitConfigs must list every distinct configuration mentioned.
- seoTitle, seoDescription, seoKeywords must be derived only from brochure content (no invented claims).
- Do not invent information — only extract what is visible in the brochure.`;

const extractFromBrochure = async (req, res, next) => {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return next({
        statusCode: 400,
        message: 'ANTHROPIC_API_KEY is not configured on the server',
        errors: ['Add ANTHROPIC_API_KEY to your server .env and restart'],
      });
    }

    if (!req.file) {
      return next({ statusCode: 400, message: 'Brochure file is required', errors: [] });
    }

    const { validateMulterFile, BROCHURE_KINDS } = require('../utils/fileContentValidation');
    validateMulterFile(req.file, {
      allowedKinds: BROCHURE_KINDS,
      coerceMimeFromExtension: true,
    });

    const { mimetype, buffer } = req.file;
    const base64 = buffer.toString('base64');

    const isPdf = mimetype === 'application/pdf';
    let mediaBlock;
    if (isPdf) {
      mediaBlock = {
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: base64 },
      };
    } else {
      const safeType = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimetype)
        ? mimetype
        : 'image/jpeg';
      mediaBlock = {
        type: 'image',
        source: { type: 'base64', media_type: safeType, data: base64 },
      };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    const headers = {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    };
    if (isPdf) {
      headers['anthropic-beta'] = 'pdfs-2024-09-25';
    }

    let response;
    try {
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5-20250929',
          max_tokens: 4096,
          temperature: 0.1,
          messages: [
            {
              role: 'user',
              content: [
                mediaBlock,
                { type: 'text', text: EXTRACT_PROMPT },
              ],
            },
          ],
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const raw = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error('[brochure extract] Claude API error:', raw?.error?.message || response.status);
      return next({
        statusCode: 502,
        message: 'Assistant request failed',
        errors: [],
      });
    }

    const text = Array.isArray(raw?.content)
      ? raw.content
          .filter((p) => p && p.type === 'text')
          .map((p) => p.text)
          .join('\n')
      : '';

    const parsed = extractJsonObject(text);
    if (!parsed) {
      return next({
        statusCode: 502,
        message: 'Claude could not extract data — brochure may be unclear or too small',
        errors: [],
      });
    }

    return res.status(200).json({
      message: 'Project details extracted successfully',
      data: normalizeExtracted(parsed),
    });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return next({ statusCode: 504, message: 'Claude request timed out (60s)', errors: [] });
    }
    return next(error);
  }
};

module.exports = { extractFromBrochure };
