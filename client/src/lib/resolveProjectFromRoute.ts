import type { Project } from "@/services/projectService";

export function slugifyKey(value?: string | null) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** `/projects/:id` or `/projects/:area/:slug` — not the catalogue `/projects`. */
export function isProjectDetailPath(pathname: string): boolean {
  return /^\/projects\/[^/]+(\/[^/]+)?\/?$/.test(pathname);
}

export function getProjectRouteLookupKeys(input: {
  slug?: string | null;
  id?: string | null;
  pidFromQuery?: string | null;
}): string[] {
  const keys: string[] = [];
  const pid = String(input.pidFromQuery || "").trim();
  const slug = String(input.slug || "").trim();
  const id = String(input.id || "").trim();
  if (pid) keys.push(pid);
  if (slug) keys.push(slug);
  if (id) keys.push(id);
  return [...new Set(keys)];
}

export function findProjectInCatalog(
  projects: Project[],
  lookupKeys: string[],
): Project | null {
  if (!projects.length || !lookupKeys.length) return null;

  for (const key of lookupKeys) {
    const seg = String(key || "").trim();
    if (!seg) continue;

    const bySlugExact = projects.find((p) => p.slug && String(p.slug).toLowerCase() === seg.toLowerCase());
    if (bySlugExact) return bySlugExact;

    const bySlugKey = projects.find((p) => slugifyKey(p.slug) === slugifyKey(seg));
    if (bySlugKey) return bySlugKey;

    const byNameKey = projects.find((p) => slugifyKey(p.name) === slugifyKey(seg));
    if (byNameKey) return byNameKey;

    const byId = projects.find((p) => String(p.id || p._id || "") === seg);
    if (byId) return byId;

    const byPreviousSlug = projects.find((p) =>
      (p.previousSlugs || []).some((s) => slugifyKey(s) === slugifyKey(seg)),
    );
    if (byPreviousSlug) return byPreviousSlug;
  }

  return null;
}
