import type { ContentBlock, ContentBlockType } from "@/cms/types";

export type BlockMeta = {
  type: ContentBlockType | string;
  label: string;
  description: string;
  defaultHeadingLevel: "h1" | "h2" | "h3";
  projectOnly?: boolean;
};

export const BLOCK_REGISTRY: BlockMeta[] = [
  { type: "hero", label: "Hero", description: "Page H1 + hero media", defaultHeadingLevel: "h1", projectOnly: true },
  { type: "offerBar", label: "Offer bar", description: "Sticky urgency strip", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "navTabs", label: "Section nav", description: "In-page tab labels", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "highlights", label: "Highlights", description: "At-a-glance stats", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "floorPlans", label: "Floor plans & pricing", description: "Unit configs", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "masterPlan", label: "Master plan", description: "Dedicated master plan media", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "about", label: "About", description: "Project about copy", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "whyChoose", label: "Why choose", description: "Why-buy cards", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "gallery", label: "Gallery", description: "Image gallery", defaultHeadingLevel: "h2" },
  { type: "amenities", label: "Amenities", description: "Amenities tabs", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "location", label: "Location", description: "Map + nearby", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "video", label: "Video", description: "YouTube / Instagram / 360", defaultHeadingLevel: "h2" },
  { type: "developer", label: "Developer", description: "Developer profile", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "expertOpinion", label: "Expert opinion", description: "Advisor note", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "faq", label: "FAQ", description: "Q&A accordion", defaultHeadingLevel: "h2" },
  { type: "similarProjects", label: "Similar projects", description: "Related listings", defaultHeadingLevel: "h2", projectOnly: true },
  { type: "richText", label: "Rich text", description: "Markdown / HTML body", defaultHeadingLevel: "h2" },
  { type: "heading", label: "Heading", description: "Standalone heading", defaultHeadingLevel: "h2" },
  { type: "image", label: "Image", description: "Single image", defaultHeadingLevel: "h2" },
  { type: "cta", label: "CTA", description: "Call to action", defaultHeadingLevel: "h2" },
  { type: "spacer", label: "Spacer", description: "Vertical space", defaultHeadingLevel: "h2" },
  { type: "divider", label: "Divider", description: "Horizontal rule", defaultHeadingLevel: "h2" },
  { type: "customHtml", label: "Custom HTML", description: "Sanitized HTML block", defaultHeadingLevel: "h2" },
  { type: "team", label: "Team", description: "Team members grid (photo, name, role, bio)", defaultHeadingLevel: "h2" },
  { type: "testimonials", label: "Testimonials", description: "Customer testimonials carousel/grid", defaultHeadingLevel: "h2" },
  { type: "partners", label: "Partners / Logos", description: "Builder/partner logos strip", defaultHeadingLevel: "h2" },
  { type: "values", label: "Values / Pillars", description: "Icon + title + description cards", defaultHeadingLevel: "h2" },
  { type: "contactForm", label: "Contact Form", description: "Embedded lead/contact form", defaultHeadingLevel: "h2" },
];

export function getBlockMeta(type: string): BlockMeta | undefined {
  return BLOCK_REGISTRY.find((b) => b.type === type);
}

export function makeBlockId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `blk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyBlock(type: ContentBlockType | string, order = 0): ContentBlock {
  const meta = getBlockMeta(type);
  return {
    id: makeBlockId(),
    type,
    enabled: true,
    order,
    version: 1,
    headingLevel: meta?.defaultHeadingLevel || "h2",
    title: meta?.label || type,
    subtitle: "",
    eyebrow: "",
    body: "",
    bodyFormat: "markdown",
    props: {},
  };
}

/** Map DOM section ids used by sticky nav. */
export const BLOCK_TYPE_TO_SECTION_ID: Record<string, string> = {
  hero: "hero",
  highlights: "highlights",
  floorPlans: "unit-configuration",
  masterPlan: "master-plan",
  about: "about",
  whyChoose: "why-choose",
  gallery: "gallery",
  amenities: "amenities",
  location: "location",
  video: "videos",
  developer: "developer",
  expertOpinion: "expert-opinion",
  faq: "faq",
  similarProjects: "similar-projects",
};
