import { DEFAULT_ROBOTS, normalizeCanonicalUrl } from "@/lib/siteUrl";

export type SeoInput = {
  title?: string;
  description?: string;
  keywords?: string[];
  /** Absolute URL of the image shown in link previews (og:image / twitter:image). */
  ogImage?: string;
  /** Absolute URL for this page (og:url + <link rel="canonical">). Normalized to propzrealty.in. */
  canonicalUrl?: string;
  /**
   * Path or URL of the favicon to show in the browser tab.
 * Pass `undefined` to keep the default favicon.png.
   * Examples: "/favicon-admin.svg", "/favicon-project.png"
   */
  favicon?: string;
  /** Defaults to indexable robots with full snippet/image preview. Use `noindex, nofollow` for login / thank-you / compare. */
  robots?: string;
};

type JsonLdObject = Record<string, unknown>;

export const META_TITLE_SUFFIX = "| Propz Realty";

const META_TITLE_SUFFIX_RE = /\|\s*Propz\s+Realty\s*$/i;

/** Ensure every public page title ends with `| Propz Realty` (idempotent). */
export const formatMetaTitle = (title: string): string => {
  const trimmed = String(title || "").trim();
  if (!trimmed) return META_TITLE_SUFFIX.replace(/^\|\s*/, "").trim();
  if (META_TITLE_SUFFIX_RE.test(trimmed)) return trimmed;
  return `${trimmed} ${META_TITLE_SUFFIX}`;
};

const upsertMeta = (name: string, content: string) => {
  let tag = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("name", name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

const upsertPropertyMeta = (property: string, content: string) => {
  let tag = document.head.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("property", property);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

const upsertLink = (rel: string, href: string, type?: string) => {
  // Match on rel (and type if provided) so "shortcut icon" and "icon" stay separate.
  const selector = type
    ? `link[rel="${rel}"][type="${type}"]`
    : `link[rel="${rel}"]`;
  let tag = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!tag) {
    tag = document.createElement("link");
    tag.setAttribute("rel", rel);
    if (type) tag.setAttribute("type", type);
    document.head.appendChild(tag);
  }
  tag.setAttribute("href", href);
};

/** Resolve a relative favicon path to an absolute URL for cross-origin clarity. */
const resolveFaviconUrl = (path: string): string => {
  if (/^https?:\/\//i.test(path)) return path;
  if (typeof window !== "undefined") {
    return `${window.location.origin}${path.startsWith("/") ? "" : "/"}${path}`;
  }
  return path;
};

const JSON_LD_PREFIX = "propz-jsonld-";

const upsertJsonLdScript = (id: string, data: JsonLdObject | JsonLdObject[]) => {
  const scriptId = `${JSON_LD_PREFIX}${id}`;
  let script = document.head.querySelector(`script#${scriptId}`) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = scriptId;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
};

const removeJsonLdScript = (id: string) => {
  const scriptId = `${JSON_LD_PREFIX}${id}`;
  const script = document.head.querySelector(`script#${scriptId}`);
  if (script && script.parentNode) {
    script.parentNode.removeChild(script);
  }
};

export const applySeo = ({
  title,
  description,
  keywords,
  ogImage,
  canonicalUrl,
  favicon,
  robots = DEFAULT_ROBOTS,
}: SeoInput) => {
  if (title) {
    const formattedTitle = formatMetaTitle(title);
    document.title = formattedTitle;
    upsertPropertyMeta("og:title", formattedTitle);
    upsertMeta("twitter:title", formattedTitle);
  }

  if (description) {
    upsertMeta("description", description);
    upsertPropertyMeta("og:description", description);
    upsertMeta("twitter:description", description);
  }

  if (keywords && keywords.length > 0) {
    upsertMeta("keywords", keywords.join(", "));
  }

  if (ogImage) {
    upsertPropertyMeta("og:image", ogImage);
    upsertMeta("twitter:image", ogImage);
    upsertMeta("twitter:card", "summary_large_image");
  }

  if (canonicalUrl) {
    const normalized = normalizeCanonicalUrl(canonicalUrl);
    upsertPropertyMeta("og:url", normalized);
    upsertMeta("twitter:url", normalized);
    upsertLink("canonical", normalized);
  }

  upsertMeta("robots", robots);
  upsertMeta("googlebot", robots);

  if (favicon) {
    const abs = resolveFaviconUrl(favicon);
    // Determine MIME type from extension
    const ext = favicon.split(".").pop()?.toLowerCase() ?? "";
    const mimeMap: Record<string, string> = {
      svg: "image/svg+xml",
      png: "image/png",
      ico: "image/x-icon",
    };
    const mimeType = mimeMap[ext] ?? "image/x-icon";
    upsertLink("icon", abs, mimeType);
    upsertLink("shortcut icon", abs, mimeType);
  }
};

/** Reset to the default site favicon (favicon.png in the web root). */
export const resetFavicon = () => {
  const defaultHref = "/favicon.png";
  upsertLink("icon", defaultHref, "image/png");
  upsertLink("shortcut icon", defaultHref, "image/png");
};

/**
 * Upsert a stable JSON-LD script tag in <head> by id.
 * Call with `null` to remove the script.
 */
export const applyJsonLd = (id: string, data: JsonLdObject | JsonLdObject[] | null) => {
  if (!id || !id.trim()) return;
  if (!data) {
    removeJsonLdScript(id);
    return;
  }
  upsertJsonLdScript(id, data);
};
