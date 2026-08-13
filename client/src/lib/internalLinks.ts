import { resolveProjectSectionId } from "@/lib/inPageNav";
import { DEFAULT_SITE_ORIGIN } from "@/lib/siteUrl";

const PROPZ_HOSTS = new Set(["propzrealty.in", "www.propzrealty.in"]);

function normalizeHost(host: string): string {
  return host.replace(/^www\./i, "").toLowerCase();
}

export function isInternalSiteHost(host: string): boolean {
  const normalized = normalizeHost(host);
  if (PROPZ_HOSTS.has(normalized)) return true;
  if (typeof window !== "undefined") {
    return normalized === normalizeHost(window.location.hostname);
  }
  return false;
}

export type InternalHref =
  | { kind: "hash"; sectionId: string }
  | { kind: "path"; to: string };

/** Resolve admin link targets to in-app hash or path navigation. */
export function parseInternalHref(href: string): InternalHref | null {
  const trimmed = String(href || "").trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("#")) {
    const sectionId = resolveProjectSectionId(trimmed.slice(1));
    return sectionId ? { kind: "hash", sectionId } : null;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { kind: "path", to: trimmed };
  }

  try {
    const url = new URL(trimmed, DEFAULT_SITE_ORIGIN);
    if (!isInternalSiteHost(url.hostname)) return null;
    const hash = url.hash ? resolveProjectSectionId(url.hash.slice(1)) : "";
    const to = `${url.pathname.replace(/\/+$/, "") || "/"}${url.search}${hash ? `#${hash}` : ""}`;
    return { kind: "path", to: to || "/" };
  } catch {
    return null;
  }
}

export function normalizePathname(pathname: string): string {
  const value = String(pathname || "/").trim() || "/";
  if (value === "/") return "/";
  return value.replace(/\/+$/, "") || "/";
}

export function isSamePagePath(targetPath: string, currentPath: string): boolean {
  return normalizePathname(targetPath) === normalizePathname(currentPath);
}

/** Split `/path?x=1#hash` into pathname, hash id (without #), and search. */
export function splitInternalPath(to: string): { pathname: string; hashId: string; search: string } {
  const [pathAndSearch, hashPart = ""] = String(to || "").split("#");
  const qIndex = pathAndSearch.indexOf("?");
  const pathname = qIndex >= 0 ? pathAndSearch.slice(0, qIndex) : pathAndSearch;
  const search = qIndex >= 0 ? pathAndSearch.slice(qIndex) : "";
  return {
    pathname,
    hashId: hashPart.trim(),
    search,
  };
}
