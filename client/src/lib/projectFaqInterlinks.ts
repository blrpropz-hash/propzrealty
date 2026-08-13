import type { DefaultProjectFaqKey } from "@/lib/projectFaqs";

export type ProjectFaqTopic = DefaultProjectFaqKey | "amenities" | "gallery";

export type ProjectFaqInPageLink = {
  sectionId: string;
  label: string;
};

export type ProjectFaqRouteLink = {
  to: string;
  label: string;
};

export type ProjectFaqAnswerLink = ProjectFaqInPageLink | ProjectFaqRouteLink;

export function isFaqRouteLink(link: ProjectFaqAnswerLink): link is ProjectFaqRouteLink {
  return "to" in link;
}

/** In-page section links appended to FAQ answers by topic. */
export function getProjectFaqAnswerLinks(
  topic: ProjectFaqTopic | null,
  options: { showDeveloperSection: boolean },
): ProjectFaqAnswerLink[] {
  if (!topic) return [];

  const plans: ProjectFaqInPageLink = {
    sectionId: "unit-configuration",
    label: "floor plans & pricing",
  };
  const about: ProjectFaqInPageLink = { sectionId: "about", label: "project overview" };
  const location: ProjectFaqInPageLink = { sectionId: "location", label: "location and map" };
  const amenities: ProjectFaqInPageLink = { sectionId: "amenities", label: "amenities" };
  const developer: ProjectFaqInPageLink = { sectionId: "developer", label: "developer profile" };
  const similar: ProjectFaqInPageLink = { sectionId: "similar-projects", label: "similar projects" };

  const withDeveloper = options.showDeveloperSection ? [developer] : [];

  switch (topic) {
    case "price":
      return [plans, about];
    case "config":
      return [plans];
    case "possession":
      return [about, plans];
    case "rera":
      return [about];
    case "developer":
      return withDeveloper.length ? withDeveloper : [about];
    case "location":
      return [location, amenities];
    case "site-visit":
      return [plans, location];
    case "compare":
      return [similar];
    case "amenities":
      return [amenities, location];
    case "gallery":
      /** Gallery lives in the hero carousel — point users to overview instead. */
      return [about, plans];
    default:
      return [];
  }
}

/** When topic cannot be inferred (custom admin copy), still link to core sections. */
export const FALLBACK_PROJECT_FAQ_LINKS: ProjectFaqInPageLink[] = [
  { sectionId: "unit-configuration", label: "floor plans & pricing" },
  { sectionId: "location", label: "location" },
  { sectionId: "amenities", label: "amenities" },
];
