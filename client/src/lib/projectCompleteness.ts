import type { Project } from "@/services/projectService";

export type CompletenessCheck = {
  key: string;
  label: string;
  weight: number;
  ok: boolean;
};

export type CompletenessResult = {
  score: number;
  checks: CompletenessCheck[];
};

const LABELS: Record<string, string> = {
  name: "Name",
  location: "Location",
  area: "Area",
  developer: "Developer",
  price: "Pricing",
  cover: "Cover image",
  gallery: "Gallery (2+)",
  units: "Unit configs",
  amenities: "Amenities (3+)",
  description: "About / description",
  map: "Map link or coordinates",
  seo: "SEO title + description",
  faqs: "FAQs",
  brochure: "Brochure",
  nearby: "Nearby places",
};

/** Client-side completeness meter — mirrors server/lib/projectCms.js weights. */
export function computeProjectCompleteness(project: Partial<Project> = {}): CompletenessResult {
  const checks: CompletenessCheck[] = [
    { key: "name", label: LABELS.name, weight: 8, ok: Boolean(String(project.name || "").trim()) },
    { key: "location", label: LABELS.location, weight: 6, ok: Boolean(String(project.location || "").trim()) },
    { key: "area", label: LABELS.area, weight: 4, ok: Boolean(String(project.area || "").trim()) },
    {
      key: "developer",
      label: LABELS.developer,
      weight: 6,
      ok: Boolean(String(project.developer || project.builder || "").trim()),
    },
    {
      key: "price",
      label: LABELS.price,
      weight: 8,
      ok: Boolean(String(project.priceRange || "").trim()),
    },
    { key: "cover", label: LABELS.cover, weight: 10, ok: Boolean(String(project.image || "").trim()) },
    {
      key: "gallery",
      label: LABELS.gallery,
      weight: 8,
      ok: Array.isArray(project.gallery) && project.gallery.filter(Boolean).length >= 2,
    },
    {
      key: "units",
      label: LABELS.units,
      weight: 10,
      ok: Array.isArray(project.unitConfigs) && project.unitConfigs.some((u) => String(u?.type || "").trim()),
    },
    {
      key: "amenities",
      label: LABELS.amenities,
      weight: 6,
      ok: Array.isArray(project.amenities) && project.amenities.filter(Boolean).length >= 3,
    },
    {
      key: "description",
      label: LABELS.description,
      weight: 6,
      ok:
        Boolean(String(project.description || "").trim()) ||
        Boolean(project.detailSections?.about?.body),
    },
    {
      key: "map",
      label: LABELS.map,
      weight: 8,
      ok:
        Boolean(String(project.locationLink || "").trim()) ||
        (Number.isFinite(Number(project.latitude)) && Number.isFinite(Number(project.longitude))),
    },
    {
      key: "seo",
      label: LABELS.seo,
      weight: 8,
      ok: Boolean(String(project.seoTitle || "").trim()) && Boolean(String(project.seoDescription || "").trim()),
    },
    {
      key: "faqs",
      label: LABELS.faqs,
      weight: 6,
      ok: Array.isArray(project.faqs) && project.faqs.some((f) => String(f?.question || "").trim()),
    },
    {
      key: "brochure",
      label: LABELS.brochure,
      weight: 4,
      ok: Boolean(String(project.brochureUrl || "").trim()),
    },
    {
      key: "nearby",
      label: LABELS.nearby,
      weight: 2,
      ok: Array.isArray(project.nearbyPlaces) && project.nearbyPlaces.some((p) => String(p?.name || "").trim()),
    },
  ];

  const earned = checks.reduce((sum, c) => sum + (c.ok ? c.weight : 0), 0);
  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  return {
    score: total ? Math.round((earned / total) * 100) : 0,
    checks,
  };
}
