/** Production site origin — canonical, OG, and JSON-LD must use this domain. */
export const DEFAULT_SITE_ORIGIN = "https://propzrealty.in";

/** Indexable pages — allows full snippets & large image previews in Google Search. */
export const DEFAULT_ROBOTS =
  "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";

export function getSiteOrigin(): string {
  const env =
    (typeof import.meta.env.VITE_SITE_ORIGIN === "string" && import.meta.env.VITE_SITE_ORIGIN.trim()) ||
    (typeof import.meta.env.VITE_PUBLIC_URL === "string" && import.meta.env.VITE_PUBLIC_URL.trim()) ||
    "";

  if (env) return env.replace(/\/+$/, "");

  if (typeof window !== "undefined") {
    return window.location.origin.replace(/\/+$/, "");
  }

  return DEFAULT_SITE_ORIGIN;
}

/** Build absolute canonical URL from a path (e.g. `/projects/foo`). */
export function buildCanonicalUrl(path: string): string {
  const origin = getSiteOrigin();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return normalizeCanonicalUrl(`${origin}${normalizedPath}`);
}

/**
 * Normalize canonical/og:url: correct domain, no trailing slash (except origin root).
 */
export function normalizeCanonicalUrl(url: string): string {
  let value = String(url || "").trim();
  if (!value) return DEFAULT_SITE_ORIGIN;

  // Always prefer .in — rewrite legacy .com / short domains
  value = value.replace(/^https?:\/\/(?:www\.)?propzrealty\.com\b/i, DEFAULT_SITE_ORIGIN);
  value = value.replace(/^https?:\/\/api\.propzrealty\.com\b/i, "https://api.propzrealty.in");
  value = value.replace(/^https?:\/\/(?:www\.)?propzrealty\.in\b/i, DEFAULT_SITE_ORIGIN);
  value = value.replace(/^https?:\/\/api\.propzrealty\.in\b/i, "https://api.propzrealty.in");
  value = value.replace(/^https?:\/\/propz\.in\b/i, DEFAULT_SITE_ORIGIN);

  try {
    const parsed = new URL(value);
    if (parsed.pathname !== "/" && parsed.pathname.endsWith("/")) {
      parsed.pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    }
    const out = parsed.toString();
    return parsed.pathname === "/" ? `${parsed.origin}/` : out.replace(/\/$/, "");
  } catch {
    return value.replace(/\/+$/, "") || DEFAULT_SITE_ORIGIN;
  }
}
