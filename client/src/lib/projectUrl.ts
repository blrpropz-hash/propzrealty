import type { Project } from "@/services/projectService";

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
  const id = String(project?.id || project?._id || "").trim();

  if (slug) return `/projects/${slug}`;

  if (readableFromName) {
    if (id && id !== readableFromName) {
      return `/projects/${readableFromName}?pid=${encodeURIComponent(id)}`;
    }
    return `/projects/${readableFromName}`;
  }

  if (id) return `/projects/${encodeURIComponent(id)}`;

  return "/projects";
}
