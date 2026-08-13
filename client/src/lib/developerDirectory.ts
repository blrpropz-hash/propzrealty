import type { Project } from "@/services/projectService";

/** Official Lodha Preferred Partner mark — used for all Lodha developer surfaces */
export const LODHA_PREFERRED_PARTNER_LOGO = "/partners/lodha-preferred-partner.png";

export function isLodhaDeveloper(name: string): boolean {
  return /\blodha\b/i.test(String(name || "").trim());
}

/** Prefer partner brand art when available; otherwise project cover. */
export function resolveDeveloperCoverImage(
  developerName: string,
  projectCover?: string,
): string | undefined {
  if (isLodhaDeveloper(developerName)) return LODHA_PREFERRED_PARTNER_LOGO;
  const cover = String(projectCover || "").trim();
  return cover || undefined;
}

/** URL-safe slug from developer / builder display name */
export function slugifyDeveloperName(name: string): string {
  const s = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "developer";
}

export type DeveloperSummary = {
  slug: string;
  name: string;
  projectCount: number;
  areas: string[];
  coverImage?: string;
};

export function getPrimaryDeveloperName(p: Project): string {
  const raw = (p.developer || p.builder || "").trim();
  if (raw) return raw;
  if (p.developerId && typeof p.developerId === "object" && "name" in p.developerId) {
    const n = String((p.developerId as { name?: string }).name || "").trim();
    if (n) return n;
  }
  return "";
}

export function buildDeveloperSummaries(projects: Project[]): DeveloperSummary[] {
  const byName = new Map<string, Project[]>();

  for (const p of projects) {
    const name = getPrimaryDeveloperName(p);
    if (!name) continue;
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name)!.push(p);
  }

  const usedSlugs = new Set<string>();
  const out: DeveloperSummary[] = [];

  for (const [name, list] of byName) {
    const base = slugifyDeveloperName(name);
    let slug = base;
    let i = 2;
    while (usedSlugs.has(slug)) {
      slug = `${base}-${i}`;
      i++;
    }
    usedSlugs.add(slug);

    const areas = [...new Set(list.map((x) => x.area).filter(Boolean))] as string[];
    out.push({
      slug,
      name,
      projectCount: list.length,
      areas: areas.sort((a, b) => a.localeCompare(b)),
      coverImage: resolveDeveloperCoverImage(name, list[0]?.image),
    });
  }

  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function getProjectsForDeveloperName(name: string, projects: Project[]): Project[] {
  const target = name.trim().toLowerCase();
  return projects.filter((p) => getPrimaryDeveloperName(p).toLowerCase() === target);
}

export function findDeveloperBySlug(slug: string, projects: Project[]): DeveloperSummary | null {
  const summaries = buildDeveloperSummaries(projects);
  return summaries.find((s) => s.slug === slug) || null;
}

export function getProjectsForSlug(slug: string, projects: Project[]): Project[] {
  const dev = findDeveloperBySlug(slug, projects);
  if (!dev) return [];
  return getProjectsForDeveloperName(dev.name, projects);
}
