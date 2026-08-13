const extractJsonObject = (text = '') => {
  if (!text || typeof text !== 'string') return null;

  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    try {
      return JSON.parse(fencedMatch[1].trim());
    } catch (_err) {
      // continue to fallback parsing
    }
  }

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  try {
    return JSON.parse(text.slice(firstBrace, lastBrace + 1));
  } catch (_err) {
    return null;
  }
};

const normalizeSeoPayload = (payload = {}) => {
  const toArray = (value) => {
    if (Array.isArray(value)) {
      return value.map((item) => String(item || '').trim()).filter(Boolean);
    }
    if (typeof value === 'string') {
      return value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
    return [];
  };

  return {
    seoTitle: String(payload.seoTitle || '').trim(),
    seoDescription: String(payload.seoDescription || '').trim(),
    seoKeywords: toArray(payload.seoKeywords),
    imageAlt: String(payload.imageAlt || '').trim(),
    galleryAlts: toArray(payload.galleryAlts),
  };
};

const buildPrompt = ({ pageType, language = 'en', inputData }) => {
  const input = JSON.stringify(inputData || {}, null, 2);

  return [
    'You are an SEO assistant for a real-estate website.',
    'Generate high-quality SEO content for the given page data.',
    'Return ONLY valid JSON, no markdown or explanation.',
    'Output JSON shape:',
    '{',
    '  "seoTitle": "string up to 60 chars",',
    '  "seoDescription": "string 140-160 chars",',
    '  "seoKeywords": ["keyword1", "keyword2", "... up to 10"],',
    '  "imageAlt": "primary image alt text",',
    '  "galleryAlts": ["alt for image 1", "alt for image 2", "..."]',
    '}',
    `pageType: ${pageType}`,
    `language: ${language}`,
    'Rules:',
    '- Make keywords location-aware when possible.',
    '- Do not use clickbait, fake claims, or keyword stuffing.',
    '- Keep tone natural and professional.',
    '- If no gallery images exist, galleryAlts can be an empty array.',
    'Input data:',
    input,
  ].join('\n');
};

const generateSeo = async (req, res, next) => {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return next({
        statusCode: 400,
        message: 'ANTHROPIC_API_KEY is not configured on the server',
        errors: ['Set ANTHROPIC_API_KEY in your server environment to enable Claude SEO generation'],
      });
    }

    const {
      pageType = 'project',
      language = 'en',
      inputData = {},
    } = req.body || {};

    const prompt = buildPrompt({ pageType, language, inputData });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    let response;
    try {
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5-20250929',
          max_tokens: 800,
          temperature: 0.3,
          messages: [
            {
              role: 'user',
              content: prompt,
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
      console.error('[seo generate] Claude API error:', raw?.error?.message || response.status);
      return next({
        statusCode: 502,
        message: 'Assistant request failed',
        errors: [],
      });
    }

    const text = Array.isArray(raw?.content)
      ? raw.content
          .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
          .map((part) => part.text)
          .join('\n')
      : '';

    const parsed = extractJsonObject(text);

    if (!parsed) {
      return next({
        statusCode: 502,
        message: 'Claude response could not be parsed as JSON',
        errors: [],
      });
    }

    const normalized = normalizeSeoPayload(parsed);

    return res.status(200).json({
      message: 'SEO content generated successfully',
      data: normalized,
    });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return next({
        statusCode: 504,
        message: 'Claude request timed out',
        errors: [],
      });
    }

    return next(error);
  }
};

module.exports = {
  generateSeo,
};
