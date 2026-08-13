import type { Project } from "@/services/projectService";
import { formatProjectDisplayName } from "@/lib/displayText";

export type ProjectSectionKey =
  | "about"
  | "unitConfiguration"
  | "gallery"
  | "amenities"
  | "location"
  | "faq"
  | "videos"
  | "virtualTour"
  | "expertOpinion"
  | "similarProjects"
  | "developer";

export type ProjectSectionCopy = {
  title?: string;
  lead?: string;
  /** FAQ block intro above the accordion */
  intro?: string;
  /** Expert opinion body (replaces auto-generated text) */
  body?: string;
};

export type ProjectDetailSections = Partial<Record<ProjectSectionKey, ProjectSectionCopy>>;

/** Strip SEO-style pipe suffixes and long keyword tails from an admin display name. */
function resolveShortDisplayLabel(
  raw: string,
  fallbackName: string,
): string {
  const trimmed = raw.trim();
  if (!trimmed) return formatProjectDisplayName(fallbackName);

  const primary = trimmed.split(/\s*\|\s*/)[0]?.trim() || trimmed;

  // Prefer segment after "|" when it looks like the real project name
  // e.g. "Premium 2 and 3 BHK … | Godrej Regent Park"
  const afterPipe = trimmed.split(/\s*\|\s*/).slice(1).map((s) => s.trim()).find(Boolean);
  if (afterPipe && afterPipe.length <= 56 && !isSeoMarketingPhrase(afterPipe)) {
    return formatProjectDisplayName(afterPipe);
  }

  if (isSeoMarketingPhrase(primary)) {
    return formatProjectDisplayName(fallbackName);
  }

  if (primary.length <= 48) return primary;

  return formatProjectDisplayName(fallbackName);
}

/** True when a string is clearly a SEO/marketing title, not a short project label. */
function isSeoMarketingPhrase(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  if (/\bfor\s+sale\b/i.test(v)) return true;
  if (/\b(apartments?|flats?|villas?)\b.+\b(bangalore|bengaluru|road)\b/i.test(v)) return true;
  if (/^(premium|luxury|spacious)\s+\d/i.test(v)) return true;
  if (/\|\s*(details|price|floor\s*plans?|photos?|amenities|location|faq)/i.test(v)) return true;
  if (v.length > 56) return true;
  return false;
}

/** Strip SEO tails: "Name by Developer — Premium" → "Name". */
export function stripProjectMarketingTail(raw: string): string {
  let name = raw.trim();
  if (!name) return name;
  name = name.split(/\s*\|\s*/)[0]?.trim() || name;
  name = name.replace(/\s+by\s+.+$/i, "").trim();
  name = name.replace(/\s*[—–-]\s*.+$/i, "").trim();
  return name;
}

/** Short name for cards, breadcrumbs, sticky nav — project title only (never SEO blurbs). */
export function getProjectPublicName(
  project: Pick<Project, "name" | "publicDisplayName">,
): string {
  const baseName = formatProjectDisplayName(
    stripProjectMarketingTail(project.name ?? "") || project.name || "",
  );
  const raw = String(project.publicDisplayName || "").trim();
  if (!raw) return baseName;

  if (isSeoMarketingPhrase(raw)) return baseName;

  const custom = resolveShortDisplayLabel(raw, baseName);
  if (!custom || isSeoMarketingPhrase(custom)) return baseName;

  // If custom label doesn't share words with the real project name, keep the official name.
  const nameTokens = baseName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
  const customLower = custom.toLowerCase();
  const overlap = nameTokens.filter((t) => customLower.includes(t));
  if (nameTokens.length >= 2 && overlap.length === 0) return baseName;

  return custom;
}

/** Hero H1 — prefers heroTitle, then publicDisplayName, then name. */
export function getProjectHeroTitle(
  project: Pick<Project, "name" | "publicDisplayName" | "heroTitle">,
): string {
  const hero = sanitizeHeroTitle(String(project.heroTitle || "").trim());
  if (hero) return hero;
  const display = String(project.publicDisplayName || "").trim();
  if (display) return sanitizeHeroTitle(display) || getProjectPublicName(project);
  return getProjectPublicName(project);
}

const HERO_NAVISH_SEGMENT =
  /^(details|price|pricing|floor\s*plans?|photos?|gallery|master\s*plan|brochure|amenities|location|overview|faq|videos?)$/i;

/** Drop "| Details | Price | …" style SEO/nav tails from a hero/display title. */
export function sanitizeHeroTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  if (!trimmed.includes("|")) return trimmed.replace(/\s+/g, " ").trim();

  const parts = trimmed
    .split("|")
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return trimmed;

  const primary = parts[0];
  const tail = parts.slice(1);
  const navishCount = tail.filter((p) => HERO_NAVISH_SEGMENT.test(p)).length;
  // Entirely a nav-style pipe list after the first segment — keep name only
  if (tail.length >= 2 && navishCount >= Math.ceil(tail.length * 0.6)) {
    return primary.replace(/\s+/g, " ").trim();
  }
  // Generic SEO title "Name | area | price" — keep the primary clause only for H1
  if (primary.length >= 8 && parts.length >= 2) {
    return primary.replace(/\s+/g, " ").trim();
  }
  return trimmed.replace(/\s+/g, " ").trim();
}

/** Hide config/area subtitle when hero already has a long SEO-style title. */
export function shouldShowHeroSubtitle(
  project: Pick<Project, "heroTitle" | "publicDisplayName">,
  heroTitle: string,
): boolean {
  if (project.heroTitle?.trim()) return false;
  if (heroTitle.includes("|") || heroTitle.length > 52) return false;
  return true;
}

/** One-line hero subtitle from project data (config · area). */
export function getProjectHeroSubtitle(
  project: Pick<Project, "sizes" | "area" | "location">,
): string {
  const parts = [project.sizes?.trim(), project.area?.trim() || project.location?.trim()].filter(
    Boolean,
  ) as string[];
  return parts.join(" · ");
}

type SectionDefaults = { title: string; lead?: string; intro?: string };

function typeInLocation(project: Project): string {
  return project.type
    ? `${project.type.charAt(0).toUpperCase()}${project.type.slice(1)} in `
    : "";
}

export function getDefaultSectionCopy(
  project: Project,
  displayName: string,
): Record<ProjectSectionKey, SectionDefaults> {
  const area = project.area || project.location || "Bengaluru";
  return {
    about: {
      title: `About ${displayName}`,
      lead: `${typeInLocation(project)}${project.location || project.area || "Bengaluru"} — overview, specs, and pricing.`,
    },
    unitConfiguration: {
      title: "Pricing & Unit Plans",
      lead:
        "Floor plans and master plans are shared on request — sign in or use WhatsApp to get the layout.",
      intro:
        "Sign in to request floor plans and master plans for this project. Full layouts are shared on WhatsApp after verification.",
    },
    gallery: {
      title: "Gallery",
    },
    amenities: {
      title: "Amenities and lifestyle",
      lead: `Community features at ${displayName}.`,
    },
    location: {
      title: "Location and Neighbourhood",
      lead: `See where ${displayName} sits in ${area} and what is nearby.`,
    },
    faq: {
      title: `FAQs about ${displayName}`,
      lead: `Common buyer questions about ${displayName}.`,
    },
    videos: {
      title: "Videos and Instagram",
      lead: `Watch ${displayName} on YouTube or Instagram.`,
    },
    virtualTour: {
      title: "360° virtual view",
      lead: "Drag or swipe to explore the immersive preview.",
    },
    expertOpinion: {
      title: "Expert opinion",
      lead: "What our team recommends before you shortlist or book a visit.",
    },
    similarProjects: {
      title: `Similar projects in ${area}`,
      lead: `Other ${project.sizes || "homes"} in ${area}.`,
    },
    developer: {
      title: `About ${project.developer || project.builder || "the developer"}`,
      lead: "",
    },
  };
}

export function resolveSectionCopy(
  project: Project,
  key: ProjectSectionKey,
): ProjectSectionCopy & { title: string; titleIsCustom: boolean; leadIsCustom: boolean } {
  const displayName = getProjectPublicName(project);
  const defaults = getDefaultSectionCopy(project, displayName);
  const stored = project.detailSections?.[key] ?? {};
  const base = defaults[key];
  const customTitle = stored.title?.trim();
  const customLead = stored.lead?.trim();
  const customIntro = stored.intro?.trim();
  const deprecatedGalleryLead = "Tap a thumbnail to preview. Images load lazily for faster browsing.";
  const resolvedLead = customLead || base.lead;
  const lead =
    key === "gallery" && resolvedLead === deprecatedGalleryLead ? undefined : resolvedLead;
  return {
    title: customTitle || base.title,
    titleIsCustom: Boolean(customTitle),
    lead,
    leadIsCustom: Boolean(customLead && lead),
    intro: customIntro || base.intro,
    introIsCustom: Boolean(customIntro),
    body: stored.body?.trim(),
  };
}

/** Message when a guest taps a floor plan (login gate). Falls back to section subheading. */
export function getFloorPlanGuestMessage(
  section: Pick<ProjectSectionCopy, "intro" | "lead"> & { intro?: string; lead?: string },
): string {
  const intro = section.intro?.trim();
  if (intro) return intro;
  return (
    section.lead?.trim() ||
    "Floor plans and master plans are shared on request — sign in or use WhatsApp to get the layout."
  );
}
