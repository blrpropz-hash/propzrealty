/**
 * Client-side CMS types + helpers (mirrors server/lib/cms).
 */

export type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "quote" | "div";

export type ContentBlockType =
  | "hero"
  | "richText"
  | "heading"
  | "image"
  | "gallery"
  | "video"
  | "cta"
  | "faq"
  | "table"
  | "list"
  | "stats"
  | "cards"
  | "floorPlans"
  | "masterPlan"
  | "amenities"
  | "location"
  | "map"
  | "developer"
  | "expertOpinion"
  | "similarProjects"
  | "customHtml"
  | "navTabs"
  | "offerBar"
  | "whyChoose"
  | "spacer"
  | "divider"
  | "highlights"
  | "about"
  | "team"
  | "testimonials"
  | "partners"
  | "values"
  | "contactForm";

export type ContentBlock = {
  id: string;
  type: ContentBlockType | string;
  enabled: boolean;
  order: number;
  headingLevel?: HeadingLevel;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  bodyFormat?: "markdown" | "html";
  props?: Record<string, unknown>;
  style?: {
    background?: string;
    spacing?: { mt?: number; mb?: number; px?: number };
    align?: "left" | "center" | "right";
  };
  visibility?: { desktop?: boolean; mobile?: boolean };
  version?: number;
};

export type PageNavItem = {
  id: string;
  label: string;
  targetSectionId: string;
  enabled?: boolean;
  order?: number;
};

export type ProjectPageLayout = {
  version: number;
  mode: "legacy" | "blocks";
  blocks: ContentBlock[];
  nav: PageNavItem[];
  seo?: { title?: string; description?: string; keywords?: string };
};

export type MasterPlanImage = {
  url: string;
  alt?: string;
  order?: number;
};

export type ProjectMasterPlan = {
  enabled: boolean;
  title: string;
  description: string;
  images: MasterPlanImage[];
  pdfUrl: string;
};

export type ResolvedProjectPage = {
  mode: "legacy" | "blocks";
  blocks: ContentBlock[];
  nav: PageNavItem[];
  seo: { title?: string; description?: string; keywords?: string };
  masterPlan: ProjectMasterPlan;
  masterPlanVisible: boolean;
};

export function isMasterPlanVisible(masterPlan?: ProjectMasterPlan | null): boolean {
  if (!masterPlan?.enabled) return false;
  const images = Array.isArray(masterPlan.images) ? masterPlan.images : [];
  return Boolean(images.length || String(masterPlan.pdfUrl || "").trim());
}

/** Drop eyebrow when it duplicates title. */
export function dedupeBlockEyebrow<T extends { eyebrow?: string; title?: string }>(block: T): T {
  const eye = String(block.eyebrow || "").trim().toLowerCase();
  const title = String(block.title || "").trim().toLowerCase();
  if (eye && title && eye === title) {
    return { ...block, eyebrow: "" };
  }
  return block;
}

export function emptyMasterPlan(): ProjectMasterPlan {
  return { enabled: false, title: "", description: "", images: [], pdfUrl: "" };
}

export function emptyPageLayout(): ProjectPageLayout {
  return { version: 1, mode: "legacy", blocks: [], nav: [], seo: {} };
}
