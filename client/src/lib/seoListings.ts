import listingsJson from "@/data/seo-listings.json";
import type { Project } from "@/services/projectService";
import { areaKeysEquivalent, getProjectEffectiveArea } from "@/lib/mapLocation";
import { matchesProjectFilters, type ProjectFilters } from "@/lib/filterProjects";

export type SeoListingConfig = {
  slug: string;
  bhk: string | null;
  propertyType: string;
  areaSlug: string | null;
  areaLabel: string | null;
  title: string;
  description: string;
  h1: string;
  intro: string;
  canonicalUrl: string;
  featured?: boolean;
  seoKeywords?: string;
};

const SEO_LISTINGS = listingsJson as SeoListingConfig[];

const slugify = (value?: string | null) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

const listingBySlug = new Map(SEO_LISTINGS.map((entry) => [entry.slug, entry]));

/** Routes that must not be handled as SEO listing slugs */
export const RESERVED_PATH_SLUGS = new Set([
  "projects",
  "compare",
  "shortlist",
  "login",
  "about",
  "why-propz",
  "contact",
  "blog",
  "developers",
  "developer",
  "admin",
  "disclaimer",
  "privacy-policy",
  "terms",
  "my-visits",
  "thank-you",
  "sitemap",
  "sitemap.xml",
  "favicon.png",
  "robots.txt",
  "llms.txt",
]);

export function getAllSeoListingSlugs(): string[] {
  return SEO_LISTINGS.map((l) => l.slug);
}

export function getSeoListingBySlug(slug: string): SeoListingConfig | undefined {
  const key = String(slug || "").trim().toLowerCase();
  if (!key || RESERVED_PATH_SLUGS.has(key)) return undefined;
  return listingBySlug.get(key);
}

export function isSeoListingSlug(slug: string): boolean {
  return Boolean(getSeoListingBySlug(slug));
}

export function filterProjectsForSeoListing(projects: Project[], config: SeoListingConfig): Project[] {
  const filters: ProjectFilters = {
    type: config.propertyType || undefined,
    bhk: config.bhk || undefined,
  };

  let list = projects.filter((p) => matchesProjectFilters(p, filters));

  if (config.areaSlug) {
    list = list.filter((p) => {
      const projectArea = getProjectEffectiveArea(p);
      return (
        areaKeysEquivalent(projectArea, config.areaSlug) ||
        areaKeysEquivalent(projectArea, config.areaLabel) ||
        slugify(projectArea) === slugify(config.areaSlug)
      );
    });
  }

  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export function seoListingToProjectsQuery(config: SeoListingConfig): string {
  const params = new URLSearchParams();
  if (config.bhk) params.set("bhk", config.bhk);
  if (config.propertyType && config.propertyType !== "all") params.set("type", config.propertyType);
  if (config.areaSlug) params.set("area", config.areaLabel || config.areaSlug);
  const q = params.toString();
  return q ? `/projects?${q}` : "/projects";
}

export function getSeoListingsGroupedByLocality(
  listings: SeoListingConfig[] = SEO_LISTINGS,
): { area: string; links: SeoListingConfig[] }[] {
  const byArea = new Map<string, SeoListingConfig[]>();

  for (const listing of listings) {
    const key = listing.areaLabel || "Bangalore";
    const list = byArea.get(key) || [];
    list.push(listing);
    byArea.set(key, list);
  }

  return [...byArea.entries()]
    .map(([area, links]) => ({
      area,
      links: links.sort((a, b) => a.h1.localeCompare(b.h1)),
    }))
    .filter((group) => group.links.length > 0)
    .sort((a, b) => a.area.localeCompare(b.area));
}

/** Featured links for footer / home (static fallback; API may override at runtime). */
export const FEATURED_SEO_LISTINGS = SEO_LISTINGS.filter((entry) => entry.featured).length
  ? SEO_LISTINGS.filter((entry) => entry.featured)
  : [
      "2-bhk-flats-in-bangalore",
      "3-bhk-flats-in-bangalore",
      "2-bhk-flats-in-whitefield",
      "3-bhk-apartments-in-bangalore",
      "villas-in-bangalore",
      "new-apartments-in-bangalore",
    ]
      .map((slug) => getSeoListingBySlug(slug))
      .filter((x): x is SeoListingConfig => Boolean(x));

export { SEO_LISTINGS };
