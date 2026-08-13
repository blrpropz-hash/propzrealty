/**
 * Homepage Builder client defaults — mirrors server/lib/homepageSections.js
 */

export type HomeSectionId =
  | "hero"
  | "heatmap"
  | "collections"
  | "builders"
  | "featured"
  | "video"
  | "journey"
  | "faq"
  | "footer-directory";

export type HomeSectionConfig = {
  id: HomeSectionId;
  enabled: boolean;
  order: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  ctaText: string;
  ctaLink: string;
  backgroundImageUrl: string;
};

export const HOME_SECTION_LABELS: Record<HomeSectionId, string> = {
  hero: "Hero",
  heatmap: "Heatmap",
  collections: "Collections",
  builders: "Builders",
  featured: "Featured Projects",
  video: "Video Showcase",
  journey: "Journey",
  faq: "FAQ",
  "footer-directory": "Footer Directory",
};

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  {
    id: "hero",
    enabled: false,
    order: 0,
    eyebrow: "",
    title: "Propz Realty — Premium properties in Bengaluru",
    subtitle: "",
    description: "",
    ctaText: "",
    ctaLink: "",
    backgroundImageUrl: "",
  },
  {
    id: "heatmap",
    enabled: true,
    order: 1,
    eyebrow: "Bangalore Areas",
    title: "Let's Find Your Home With Tech",
    subtitle: "",
    description: "",
    ctaText: "All in {area}",
    ctaLink: "/projects",
    backgroundImageUrl: "",
  },
  {
    id: "collections",
    enabled: true,
    order: 2,
    eyebrow: "Featured Collections",
    title: "Best for Residential Home Buyers and Savvy Investors",
    subtitle:
      "More than a property portal, Propz Realty is your private property advisor. We take the time to understand your budget, commute, family priorities, and lifestyle before creating a personalized shortlist and arranging visits only to the most suitable homes.",
    description: "",
    ctaText: "View collection",
    ctaLink: "/projects",
    backgroundImageUrl: "",
  },
  {
    id: "builders",
    enabled: true,
    order: 3,
    eyebrow: "Builders Showcase",
    title: "Bangalore's Finest Developers",
    subtitle: "Swipe to explore builder portfolios with verified listings.",
    description: "",
    ctaText: "View all",
    ctaLink: "/developers",
    backgroundImageUrl: "",
  },
  {
    id: "featured",
    enabled: true,
    order: 4,
    eyebrow: "Featured Projects",
    title: "Browse by Category",
    subtitle: "Swipe through premium inventory by property type.",
    description: "",
    ctaText: "View all",
    ctaLink: "/projects",
    backgroundImageUrl: "",
  },
  {
    id: "video",
    enabled: true,
    order: 5,
    eyebrow: "Video Showcase",
    title: "Experience projects before you visit",
    subtitle: "Cinematic walkthroughs and developer stories.",
    description: "",
    ctaText: "",
    ctaLink: "",
    backgroundImageUrl: "",
  },
  {
    id: "journey",
    enabled: true,
    order: 6,
    eyebrow: "Buying Journey",
    title: "An advisory-first path to your home",
    subtitle:
      "Private guidance from discovery to decision — curated for your family, not a self-serve listing portal.",
    description: "",
    ctaText: "",
    ctaLink: "",
    backgroundImageUrl: "",
  },
  {
    id: "faq",
    enabled: true,
    order: 7,
    eyebrow: "FAQ",
    title: "Questions, answered with clarity",
    subtitle: "Straight answers on comparing homes, visits, documentation, and how Propz advises buyers.",
    description: "",
    ctaText: "",
    ctaLink: "",
    backgroundImageUrl: "",
  },
  {
    id: "footer-directory",
    enabled: true,
    order: 8,
    eyebrow: "Explore by locality",
    title: "Homes across Bengaluru",
    subtitle: "",
    description: "",
    ctaText: "",
    ctaLink: "",
    backgroundImageUrl: "",
  },
];

export function mergeHomeSections(partial?: HomeSectionConfig[] | null): HomeSectionConfig[] {
  const byId = new Map<string, HomeSectionConfig>();
  (partial || []).forEach((s) => {
    if (s?.id) byId.set(s.id, { ...s });
  });
  DEFAULT_HOME_SECTIONS.forEach((def) => {
    if (!byId.has(def.id)) byId.set(def.id, { ...def });
  });
  return [...byId.values()]
    .filter((s) => s.id in HOME_SECTION_LABELS)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((s, i) => ({ ...s, order: i }));
}

export function enabledHomeSections(sections?: HomeSectionConfig[] | null): HomeSectionConfig[] {
  return mergeHomeSections(sections).filter((s) => s.enabled !== false);
}

/** Resolve heading fields with fallbacks to defaults for a section id. */
export function sectionCopy(config: HomeSectionConfig | undefined, id: HomeSectionId) {
  const def = DEFAULT_HOME_SECTIONS.find((d) => d.id === id)!;
  const c = config || def;
  return {
    eyebrow: c.eyebrow || def.eyebrow,
    title: c.title || def.title,
    subtitle: typeof c.subtitle === "string" ? c.subtitle : def.subtitle,
    description: c.description || def.description,
    ctaText: c.ctaText || def.ctaText,
    ctaLink: c.ctaLink || def.ctaLink,
    backgroundImageUrl: c.backgroundImageUrl || "",
  };
}
