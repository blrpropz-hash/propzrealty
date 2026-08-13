/**
 * Client-side mirror of `server/lib/cms/resolveProjectPage.js`'s `synthesizeLegacyBlocks` — used to
 * seed `pageLayout.blocks` from a project's current legacy fields without flipping `pageLayout.mode`.
 */
import { createEmptyBlock } from "@/cms/blockRegistry";
import type { ContentBlock, PageNavItem } from "@/cms/types";
import { emptyMasterPlan, isMasterPlanVisible } from "@/cms/types";
import type { Project } from "@/services/projectService";
import { getProjectPublicName } from "@/lib/projectDetailSections";

type SectionCopy = { title: string; lead: string; intro: string; body: string };

function sectionCopy(
  detailSections: Project["detailSections"] | undefined,
  key: string,
): SectionCopy {
  const s = (detailSections && (detailSections as Record<string, Record<string, string>>)[key]) || {};
  return {
    title: String(s.title || "").trim(),
    lead: String(s.lead || "").trim(),
    intro: String(s.intro || "").trim(),
    body: String(s.body || "").trim(),
  };
}

export const DEFAULT_PROJECT_NAV: PageNavItem[] = [
  { id: "overview", label: "Overview", targetSectionId: "hero", enabled: true, order: 0 },
  { id: "pricing", label: "Pricing", targetSectionId: "unit-configuration", enabled: true, order: 1 },
  { id: "about", label: "About", targetSectionId: "about", enabled: true, order: 2 },
  { id: "amenities", label: "Amenities", targetSectionId: "amenities", enabled: true, order: 3 },
  { id: "location", label: "Location", targetSectionId: "location", enabled: true, order: 4 },
];

export function seedProjectPageBlocks(project: Project): ContentBlock[] {
  const name = getProjectPublicName(project) || project.name || "Project";
  const ds = project.detailSections;
  const about = sectionCopy(ds, "about");
  const units = sectionCopy(ds, "unitConfiguration");
  const amenities = sectionCopy(ds, "amenities");
  const location = sectionCopy(ds, "location");
  const faq = sectionCopy(ds, "faq");
  const developer = sectionCopy(ds, "developer");
  const expert = sectionCopy(ds, "expertOpinion");
  const similar = sectionCopy(ds, "similarProjects");
  const videos = sectionCopy(ds, "videos");
  const gallery = sectionCopy(ds, "gallery");
  const mp = { ...emptyMasterPlan(), ...(project.masterPlan || {}) };

  const blocks: ContentBlock[] = [];
  let order = 0;
  const push = (type: string, patch: Partial<ContentBlock>) => {
    blocks.push({ ...createEmptyBlock(type, order), ...patch, order });
    order += 1;
  };

  push("hero", {
    headingLevel: "h1",
    title: String(project.heroTitle || project.publicDisplayName || name).trim() || name,
    subtitle: [project.sizes, project.area || project.location].filter(Boolean).join(" · "),
  });

  push("offerBar", { title: `${project.status || "New"} offer on ${name}` });

  push("navTabs", { title: "Page navigation" });

  push("highlights", {
    title: "Quick project highlights",
    subtitle: "Key facts buyers check first",
    props: { source: "highlightItems" },
  });

  push("floorPlans", {
    title: units.title || "Pricing & Unit Plans",
    subtitle: units.lead || "Review configurations and pick the layout that fits your family.",
    body: units.body || "",
    props: { guestLoginMessage: units.intro || "" },
  });

  if (isMasterPlanVisible(mp)) {
    push("masterPlan", {
      title: mp.title || "Master Plan",
      body: mp.description || "",
      props: { source: "masterPlan" },
    });
  }

  push("about", {
    title: about.title || `About ${name}`,
    subtitle: about.lead || "",
    body: about.body || project.description || "",
  });

  push("whyChoose", {
    title: `Why buyers choose ${name}`,
    subtitle: "Reasons families and investors shortlist this project",
    props: { source: "auto" },
  });

  if ((project.gallery || []).length || project.image) {
    push("gallery", {
      title: gallery.title || "Gallery",
      subtitle: gallery.lead || "Project visuals",
      props: { source: "gallery" },
    });
  }

  push("amenities", {
    title: amenities.title || "Amenities and lifestyle",
    subtitle: amenities.lead || "",
    body: amenities.body || "",
    props: { source: "amenities" },
  });

  push("location", {
    title: location.title || "Location and Neighbourhood",
    subtitle: location.lead || "",
    body: location.body || "",
    props: { source: "location" },
  });

  if (project.youtubeUrl || project.instagramReelUrl) {
    push("video", {
      title: videos.title || "Project videos",
      subtitle: videos.lead || "",
      props: { source: "videos" },
    });
  }

  if (project.developer || project.builder) {
    push("developer", {
      title: developer.title || `About ${project.developer || project.builder}`,
      body: developer.body || "",
    });
  }

  push("expertOpinion", {
    title: expert.title || "Expert opinion",
    body: expert.body || "",
  });

  push("faq", {
    title: faq.title || `FAQs about ${name}`,
    subtitle: faq.intro || faq.lead || "",
    props: { source: "faqs" },
  });

  push("similarProjects", {
    title: similar.title || "Similar Projects",
    subtitle: similar.lead || "",
  });

  return blocks;
}
