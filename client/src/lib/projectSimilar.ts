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

/** Extract BHK tokens like "2", "3" from sizes / unit configs. */
export function extractProjectBhks(project: Partial<Project>): string[] {
  const found = new Set<string>();
  const scan = (text?: string | null) => {
    if (!text) return;
    const matches = String(text).matchAll(/(\d+(?:\.\d+)?)\s*bhk/gi);
    for (const m of matches) found.add(m[1]);
  };
  scan(project.sizes);
  (project.unitConfigs || []).forEach((u) => scan(u?.type));
  return Array.from(found);
}

function sameLocality(a: Project, b: Project): boolean {
  const areaA = slugify(getProjectEffectiveArea(a));
  const areaB = slugify(getProjectEffectiveArea(b));
  if (areaA && areaB && areaA === areaB) return true;
  const locA = slugify(a.location);
  const locB = slugify(b.location);
  if (locA && locB && locA === locB) return true;
  if (a.location?.trim() && b.location?.trim() && a.location.trim() === b.location.trim()) return true;
  return false;
}

function sharesConfiguration(a: Project, b: Project): boolean {
  const bhksA = extractProjectBhks(a);
  const bhksB = extractProjectBhks(b);
  if (!bhksA.length || !bhksB.length) {
    const sizesA = String(a.sizes || "").toLowerCase();
    const sizesB = String(b.sizes || "").toLowerCase();
    return Boolean(sizesA && sizesB && (sizesA.includes(sizesB) || sizesB.includes(sizesA)));
  }
  return bhksA.some((bhk) => bhksB.includes(bhk));
}

/** Similar = same locality + overlapping BHK configuration. */
export function findSimilarProjects(current: Project, pool: Project[], limit = 3): Project[] {
  const currentId = String(current.id || current._id || "");
  return pool
    .filter((p) => String(p.id || p._id || "") !== currentId)
    .map((p) => {
      let score = 0;
      if (sameLocality(current, p)) score += 5;
      if (sharesConfiguration(current, p)) score += 4;
      if (p.type === current.type) score += 1;
      return { project: p, score };
    })
    .filter((row) => row.score >= 7)
    .sort((a, b) => b.score - a.score || a.project.name.localeCompare(b.project.name))
    .slice(0, limit)
    .map((row) => row.project);
}
