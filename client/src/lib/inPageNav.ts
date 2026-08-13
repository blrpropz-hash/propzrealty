/** Main site nav + offer bar + conversion nav — anchors sit below all three */
export const PROJECT_SECTION_SCROLL_OFFSET_PX = 180;

/** Map admin-friendly anchor names to real section element ids. */
const PROJECT_SECTION_ALIASES: Record<string, string> = {
  about: "about",
  overview: "about",
  "floor-plans": "unit-configuration",
  floorplans: "unit-configuration",
  floor_plans: "unit-configuration",
  "floor plans": "unit-configuration",
  plans: "unit-configuration",
  pricing: "unit-configuration",
  "unit-configuration": "unit-configuration",
  unit_configuration: "unit-configuration",
  gallery: "gallery",
  amenities: "amenities",
  location: "location",
  map: "location",
  faq: "faq",
  faqs: "faq",
  videos: "videos",
  "virtual-tour": "virtual-tour",
  virtual_tour: "virtual-tour",
  "360": "virtual-tour",
  developer: "developer",
  "similar-projects": "similar-projects",
  similar: "similar-projects",
};

export function resolveProjectSectionId(raw: string): string {
  const key = String(raw || "").replace(/^#/, "").trim().toLowerCase();
  if (!key) return "";
  return PROJECT_SECTION_ALIASES[key] || key;
}

/** Smooth-scroll to a section id on the project detail page (or any page with matching id). */
export function scrollToProjectSection(id: string, offsetPx = PROJECT_SECTION_SCROLL_OFFSET_PX) {
  const sectionId = resolveProjectSectionId(id);
  if (!sectionId) return;
  const el = document.getElementById(sectionId);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - offsetPx;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  window.history.replaceState(null, "", `#${sectionId}`);
}
