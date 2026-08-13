/**
 * AI-assisted field extraction for low-confidence import slices only.
 * Uses the raw Anthropic Messages API (same pattern as brochureController.js).
 * Never invents facts — the prompt is constrained to the supplied text and
 * this module silently no-ops (leaving heuristic confidence as-is) when
 * ANTHROPIC_API_KEY is not configured.
 */

const CONFIDENCE_THRESHOLD = 75;

const extractJsonObject = (text = '') => {
  if (!text || typeof text !== 'string') return null;

  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    try {
      return JSON.parse(fencedMatch[1].trim());
    } catch (_e) {
      // fall through to brace scan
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

const buildPrompt = (fieldId, unmatchedText) => `You are helping map free-form real-estate document text into a structured CMS field.

Field to fill: "${fieldId}"

Rules:
- Use ONLY the text given below. Never invent facts, numbers, prices, URLs, or links that are not present in the text.
- If the text does not contain relevant information for this field, return {"title": "", "body": ""}.
- Return ONLY valid JSON with this exact shape: {"title": "short heading or empty string", "body": "plain text or markdown body, no invented content"}.

TEXT:
"""
${String(unmatchedText || '').slice(0, 6000)}
"""`;

/**
 * @param {string} apiKey
 * @param {string} fieldId
 * @param {string} text
 * @returns {Promise<{title: string, body: string}|null>}
 */
const callClaudeForField = async (apiKey, fieldId, text) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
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
        max_tokens: 1024,
        temperature: 0,
        messages: [{ role: 'user', content: buildPrompt(fieldId, text) }],
      }),
      signal: controller.signal,
    });
    const raw = await response.json().catch(() => ({}));
    if (!response.ok) return null;
    const responseText = Array.isArray(raw?.content)
      ? raw.content.filter((p) => p && p.type === 'text').map((p) => p.text).join('\n')
      : '';
    const parsed = extractJsonObject(responseText);
    if (!parsed) return null;
    return {
      title: String(parsed.title || '').trim().slice(0, 200),
      body: String(parsed.body || '').trim().slice(0, 20000),
    };
  } catch (_err) {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Run Claude on low-confidence fields only (confidence < CONFIDENCE_THRESHOLD).
 * Fields with no ANTHROPIC_API_KEY configured, or whose Claude call fails, are
 * returned unchanged so the preview still reflects heuristic-only output.
 * @param {Record<string, {value: object, confidence: number, source: string}>} fields
 * @param {Array<{heading: string, body: string}>} [unmatchedSections]
 * @returns {Promise<{ fields: object, aiAssisted: boolean }>}
 */
const applyClaudeAssist = async (fields, unmatchedSections = []) => {
  const apiKey = String(process.env.ANTHROPIC_API_KEY || '').trim();
  if (!apiKey) {
    return { fields, aiAssisted: false };
  }

  let aiAssisted = false;
  const updated = { ...fields };

  const lowConfidenceEntries = Object.entries(updated).filter(
    ([, entry]) => (entry?.confidence ?? 0) < CONFIDENCE_THRESHOLD,
  );

  for (const [fieldId, entry] of lowConfidenceEntries) {
    const sourceText = entry?.value?.body || entry?.value?.title || '';
    if (!String(sourceText).trim()) continue;
    // eslint-disable-next-line no-await-in-loop
    const result = await callClaudeForField(apiKey, fieldId, sourceText);
    if (result && (result.title || result.body)) {
      updated[fieldId] = {
        value: {
          ...entry.value,
          title: result.title || entry.value.title,
          body: result.body || entry.value.body,
        },
        confidence: Math.max(entry.confidence, 78),
        source: 'ai',
      };
      aiAssisted = true;
    }
  }

  void unmatchedSections; // reserved for future "recover missing field from leftovers" pass

  return { fields: updated, aiAssisted };
};

module.exports = {
  CONFIDENCE_THRESHOLD,
  callClaudeForField,
  applyClaudeAssist,
};
