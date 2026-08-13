/** Known project names where DB copy needs a fixed public display form. */
const PROJECT_DISPLAY_NAME_ALIASES: Record<string, string> = {
  "isha hi life": "Isha Hilife",
  "isha hilife": "Isha Hilife",
  "isha hi-life": "Isha Hilife",
  "isha hi life bangalore": "Isha Hilife",
};

const PRESERVE_TOKENS: Record<string, string> = {
  faq: "FAQ",
  faqs: "FAQs",
  rera: "RERA",
  bhk: "BHK",
};

function capitalizeToken(token: string): string {
  if (!token) return token;
  const bare = token.replace(/[^a-zA-Z0-9°]/g, "");
  const key = bare.toLowerCase();
  if (PRESERVE_TOKENS[key]) return PRESERVE_TOKENS[key];
  if (/^\d/.test(token)) return token;
  const lower = token.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Section headings: capitalize each word; use "and" instead of "&". */
export function toHeadingTitleCase(input: string): string {
  const normalized = input.replace(/\s*&\s*/g, " and ").replace(/\s+/g, " ").trim();
  return normalized.replace(/[A-Za-z0-9°]+/g, (word) => capitalizeToken(word));
}

/** Clean admin/SEO headings for on-page display. */
export function normalizePublicHeading(input: string): string {
  return input.replace(/\s*&\s*/g, " and ").replace(/\s+/g, " ").trim();
}

/** Public project name (hero, headings, breadcrumbs). */
export function formatProjectDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  const aliasKey = trimmed.toLowerCase().replace(/\s+/g, " ");
  if (PROJECT_DISPLAY_NAME_ALIASES[aliasKey]) {
    return PROJECT_DISPLAY_NAME_ALIASES[aliasKey];
  }
  return trimmed
    .split(/\s+/)
    .map((word) => capitalizeToken(word))
    .join(" ");
}
