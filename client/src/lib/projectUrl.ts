import type { Project } from "@/services/projectService";
import { getProjectEffectiveArea } from "@/lib/mapLocation";

const slugify = (value?: string | null) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Build readable project URLs.
 * - Prefer backend slug when available
 * - Otherwise use name-based slug and keep id in query for data lookup fallback
 */
export function getProjectUrl(project: Partial<Project> | null | undefined): string {
  const slug = slugify(project?.slug);
  const readableFromName = slugify(project?.name);
  const areaSlug = slugify(project ? getProjectEffectiveArea(project as Project) : "");
  const id = String(project?.id || project?._id || "").trim();

  if (slug) return areaSlug ? `/projects/${areaSlug}/${slug}` : `/projects/${slug}`;

  if (readableFromName) {
    if (id && id !== readableFromName) {
      return areaSlug
        ? `/projects/${areaSlug}/${readableFromName}?pid=${encodeURIComponent(id)}`
        : `/projects/${readableFromName}?pid=${encodeURIComponent(id)}`;
    }
    return areaSlug ? `/projects/${areaSlug}/${readableFromName}` : `/projects/${readableFromName}`;
  }

  if (id) return areaSlug ? `/projects/${areaSlug}/${encodeURIComponent(id)}` : `/projects/${encodeURIComponent(id)}`;

  return "/projects";
}
