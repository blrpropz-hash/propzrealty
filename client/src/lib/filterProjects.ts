import { projects } from "@/data/projects";
import { getProjects } from "@/services/projectService";
import type { Project } from "@/services/projectService";
import { areaKeysEquivalent, getProjectEffectiveArea } from "@/lib/mapLocation";

export interface ProjectFilters {
  searchQuery?: string;
  area?: string;
  type?: string;
  status?: string;
  bhk?: string;
  priceMin?: number; // in Lakhs
  priceMax?: number; // in Lakhs
  possession?: string;
  /** Developer / builder name (partial match) */
  developer?: string;
  /** Every selected token must appear in the project's amenities (substring match, case-insensitive) */
  amenities?: string[];
  /** "all" = every selected amenity must match (default). "any" = at least one. */
  amenitiesMatch?: "all" | "any";
  /** Only projects with a non-empty RERA field */
  hasReraOnly?: boolean;
}

export type ProjectSortOption = "relevance" | "price_asc" | "price_desc" | "newest";

/**
 * Parse a price range string like "₹1.2 Cr - ₹2.5 Cr" or "₹80 L onwards"
 * Returns [minLakhs, maxLakhs]
 */
export function parsePriceRange(priceRange?: string): [number, number] {
  if (!priceRange) return [0, Infinity];
  const normalizeUnit = (raw?: string | null): "cr" | "l" | null => {
    if (!raw) return null;
    const lower = raw.toLowerCase();
    if (/(cr|crore)/.test(lower)) return "cr";
    if (/(^|\s)(l|lac|lakh|lakhs)(\s|$)/.test(lower)) return "l";
    return null;
  };

  const toLakhs = (num: number, unit: "cr" | "l" | null): number => {
    if (!Number.isFinite(num)) return 0;
    if (unit === "cr") return num * 100;
    if (unit === "l") return num;
    // If no explicit unit and number looks like rupees, convert to lakhs.
    if (num >= 100000) return num / 100000;
    return num;
  };

  const parseSegment = (segment: string, fallbackUnit: "cr" | "l" | null): number => {
    const numMatch = segment.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
    if (!numMatch) return 0;
    const num = parseFloat(numMatch[1]);
    const unit = normalizeUnit(segment) || fallbackUnit;
    return toLakhs(num, unit);
  };

  const globalUnit = normalizeUnit(priceRange);

  // Try range patterns like "2.6 - 4.2 Cr" where first segment may omit unit.
  const rangeParts = priceRange.split(/[-–]/).map((p) => p.trim()).filter(Boolean);
  if (rangeParts.length >= 2) {
    const rightUnit = normalizeUnit(rangeParts[1]);
    const leftUnit = normalizeUnit(rangeParts[0]);
    const min = parseSegment(rangeParts[0], leftUnit || rightUnit || globalUnit);
    const max = parseSegment(rangeParts[1], rightUnit || leftUnit || globalUnit);
    if (max >= min && max > 0) {
      return [min, max];
    }
  }

  // "onwards" / single value
  const single = priceRange.match(/(\d+(?:\.\d+)?)(?:\s*)(cr|crore|l|lac|lakh|lakhs)?/i);
  if (single) {
    const min = toLakhs(parseFloat(single[1]), normalizeUnit(single[2]) || globalUnit);
    return [min, Infinity];
  }

  return [0, Infinity];
}

function normalizeValue(value?: string | null) {
  return (value ?? "").trim().toLowerCase();
}

const slugifyArea = (value?: string | null) =>
  normalizeValue(value)
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

function isActiveFilter(value?: string | null) {
  const normalized = normalizeValue(value);
  return normalized.length > 0 && normalized !== "all";
}

export function getProjectBhkOptions(project: Project) {
  const bhkValues = new Set<string>();
  const addFromText = (value?: string | null) => {
    const source = String(value || "");
    if (!source.trim()) return;
    // "3 BHK", "2.5 BHK"
    const re = /\b(\d+(?:\.\d+)?)\s*bhk\b/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(source)) !== null) {
      bhkValues.add(m[1]);
    }
    // "1 & 2 BHK", "1, 2 and 3 BHK" — comma must be followed by space so "1,200" sq.ft is not split
    const compound = /\b(\d+(?:\.\d+)?)((?:\s*(?:,\s+|&\s+|(?:\s+and\s+))\s*\d+(?:\.\d+)?)+)\s*bhk\b/gi;
    while ((m = compound.exec(source)) !== null) {
      bhkValues.add(m[1]);
      const nums = m[2].match(/\d+(?:\.\d+)?/g);
      if (nums) for (const n of nums) bhkValues.add(n);
    }
  };

  for (const unit of project.unitConfigs || []) {
    addFromText(unit.type);
  }

  // Fallback for listings where unitConfigs are sparse but BHK appears in rich text fields.
  addFromText(project.sizes);
  addFromText(project.name);
  addFromText(project.description);

  return [...bhkValues];
}

function matchesSearch(project: Project, searchQuery?: string) {
  const query = normalizeValue(searchQuery);

  if (!query) {
    return true;
  }

  const searchableText = [
    project.name || "",
    project.developer || project.builder || "",
    project.location || "",
    project.area || "",
    project.type || "",
    project.status || "",
    project.priceRange || "",
    project.pricePerSqft || "",
    project.sizes || "",
    project.units || "",
    project.description || "",
    ...(project.amenities || []),
    ...(project.unitConfigs || []).flatMap((unit) => [
      unit.type,
      unit.size,
      unit.superBuiltUp,
      unit.carpetArea,
      unit.price,
    ]),
  ]
    .join(" ")
    .toLowerCase();

  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => searchableText.includes(token));
}

export function matchesProjectFilters(project: Project, filters: ProjectFilters) {
  if (!matchesSearch(project, filters.searchQuery)) {
    return false;
  }

  if (isActiveFilter(filters.area)) {
    const filterArea = normalizeValue(filters.area);
    const filterSlug = slugifyArea(filters.area);
    const projectAreaRaw = getProjectEffectiveArea(project);
    const projectArea = normalizeValue(projectAreaRaw);
    const projectSlug = slugifyArea(projectAreaRaw);
    const matches =
      projectArea === filterArea ||
      projectSlug === filterSlug ||
      areaKeysEquivalent(projectAreaRaw, filters.area);
    if (!matches) {
      return false;
    }
  }

  if (isActiveFilter(filters.type) && normalizeValue(project.type) !== normalizeValue(filters.type)) {
    return false;
  }

  if (isActiveFilter(filters.status) && normalizeValue(project.status) !== normalizeValue(filters.status)) {
    return false;
  }

  if (isActiveFilter(filters.bhk)) {
    const bhkToMatch = normalizeValue(filters.bhk);
    const bhkOptions = getProjectBhkOptions(project);

    if (!bhkOptions.some((option) => normalizeValue(option) === bhkToMatch)) {
      return false;
    }
  }

  if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
    const [projMin, projMax] = parsePriceRange(project.priceRange);
    const filterMin = filters.priceMin ?? 0;
    const filterMax = filters.priceMax ?? Infinity;
    // Project overlaps with filter range
    if (projMax < filterMin || projMin > filterMax) {
      return false;
    }
  }

  if (isActiveFilter(filters.possession)) {
    const projPossession = normalizeValue(project.possession);
    const filterPossession = normalizeValue(filters.possession);
    if (!projPossession.includes(filterPossession)) {
      return false;
    }
  }

  if (isActiveFilter(filters.developer)) {
    const needle = normalizeValue(filters.developer);
    const dev = normalizeValue(project.developer || project.builder || "");
    const populated =
      project.developerId && typeof project.developerId === "object" && "name" in project.developerId
        ? normalizeValue((project.developerId as { name?: string }).name || "")
        : "";
    if (!dev.includes(needle) && !populated.includes(needle)) {
      return false;
    }
  }

  if (filters.amenities && filters.amenities.length > 0) {
    const haystack = (project.amenities || []).join(" ").toLowerCase();
    const mode = filters.amenitiesMatch === "any" ? "any" : "all";
    if (mode === "any") {
      const ok = filters.amenities.some((a) => {
        const t = normalizeValue(a);
        return t && haystack.includes(t);
      });
      if (!ok) return false;
    } else {
      const ok = filters.amenities.every((a) => {
        const t = normalizeValue(a);
        return t && haystack.includes(t);
      });
      if (!ok) return false;
    }
  }

  if (filters.hasReraOnly) {
    const r = String(project.rera || "").trim();
    if (!r) return false;
  }

  return true;
}

/** Parse a numeric ₹/sq.ft style string for rough filtering (returns 0 if unknown). */
export function parsePricePerSqftRaw(value?: string | null): number {
  if (!value) return 0;
  const m = value.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  if (!m) return 0;
  return parseFloat(m[1]) || 0;
}

export function sortProjects(list: Project[], sortBy: ProjectSortOption): Project[] {
  const copy = [...list];
  if (sortBy === "relevance") return copy;

  if (sortBy === "price_asc") {
    copy.sort((a, b) => parsePriceRange(a.priceRange)[0] - parsePriceRange(b.priceRange)[0]);
    return copy;
  }
  if (sortBy === "price_desc") {
    copy.sort((a, b) => parsePriceRange(b.priceRange)[0] - parsePriceRange(a.priceRange)[0]);
    return copy;
  }
  if (sortBy === "newest") {
    copy.sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      return tb - ta;
    });
    return copy;
  }
  return copy;
}

export function filterProjects(filters: ProjectFilters, projectList: Project[] = projects as Project[]) {
  return (projectList || []).filter((project) => matchesProjectFilters(project, filters));
}

export function getAvailableAreas(projectList: Project[] = projects as Project[]) {
  return [...new Set(projectList.map((project) => getProjectEffectiveArea(project)).filter(Boolean) as string[])].sort((left, right) =>
    left.localeCompare(right),
  );
}

export function getAvailableBhkValues(projectList: Project[] = projects as Project[]) {
  const bhkValues = new Set<string>();

  for (const project of projectList) {
    for (const bhk of getProjectBhkOptions(project)) {
      bhkValues.add(bhk);
    }
  }

  return [...bhkValues].sort((left, right) => Number(left) - Number(right));
}

export function getAvailablePossessionValues(projectList: Project[] = projects as Project[]) {
  const values = new Set<string>();
  for (const p of projectList) {
    if (p.possession) {
      // Extract year from strings like "December 2026", "Q2 2025", "Ready to Move"
      const yearMatch = p.possession.match(/\b(20\d{2})\b/);
      if (yearMatch) values.add(yearMatch[1]);
      else values.add(p.possession.trim());
    }
  }
  return [...values].sort();
}

export function getAvailableDevelopers(projectList: Project[] = projects as Project[]) {
  const names = new Set<string>();
  for (const p of projectList) {
    const raw = (p.developer || p.builder || "").trim();
    if (raw) names.add(raw);
    if (p.developerId && typeof p.developerId === "object" && "name" in p.developerId) {
      const n = String((p.developerId as { name?: string }).name || "").trim();
      if (n) names.add(n);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

/** Distinct amenity labels across projects, most common first (capped). */
export function getAvailableAmenities(projectList: Project[] = projects as Project[], limit = 32) {
  const counts = new Map<string, number>();
  for (const p of projectList) {
    for (const raw of p.amenities || []) {
      const label = String(raw || "").trim();
      if (!label) continue;
      counts.set(label, (counts.get(label) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k]) => k)
    .slice(0, limit);
}

// Helper for API-backed pages that fetch project list at runtime.
export async function filterProjectsFromApi(filters: ProjectFilters) {
  const apiProjects = await getProjects();
  return filterProjects(filters, apiProjects as Project[]);
}

