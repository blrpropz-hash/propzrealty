import type { LucideIcon } from "lucide-react";
import {
  Building,
  Calendar,
  FileBadge,
  IndianRupee,
  Maximize,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import type { Project } from "@/services/projectService";

export type ProjectHighlightItem = { label: string; value: string };

const HIGHLIGHT_ICONS: LucideIcon[] = [
  IndianRupee,
  Building,
  Maximize,
  Users,
  Calendar,
  Shield,
  Sparkles,
  FileBadge,
];

type Spec = { label: string; value: (p: Project) => string };

const HIGHLIGHT_SPECS: Spec[] = [
  {
    label: "Starting Price",
    value: (p) => String(p.priceRange ?? "").trim(),
  },
  {
    label: "Configuration",
    value: (p) => String(p.sizes ?? "").trim(),
  },
  {
    label: "Total Units",
    value: (p) => String(p.units ?? "").trim(),
  },
  {
    label: "Possession",
    value: (p) => String(p.possession ?? "").trim(),
  },
  {
    label: "Property Type",
    value: (p) => String(p.type ?? "").trim(),
  },
  {
    label: "Amenities",
    value: (p) => {
      const n = (p.amenities || []).filter(Boolean).length;
      return n > 0 ? `${n}+` : "";
    },
  },
  {
    label: "RERA",
    value: (p) => {
      const r = String(p.rera ?? "").trim();
      if (!r) return "";
      return r.length > 18 ? `${r.slice(0, 16)}…` : r;
    },
  },
];

/** Drop detailed pricing rows — only Starting Price is shown publicly. */
function isHiddenPriceDetailLabel(label: string): boolean {
  const t = label.toLowerCase();
  if (t.includes("starting")) return false;
  return (
    t.includes("sq.ft") ||
    t.includes("sqft") ||
    t.includes("per sq") ||
    t.includes("price/") ||
    t.includes("unit price") ||
    t === "price"
  );
}

export function getDefaultHighlightItems(
  project: Project,
): ProjectHighlightItem[] {
  const items = HIGHLIGHT_SPECS.map(({ label, value }) => ({
    label,
    value: value(project) || "—",
  })).filter((row) => row.value && row.value !== "—");

  // Always keep core strip even if sparse
  if (items.length >= 4) return items.slice(0, 8);
  return HIGHLIGHT_SPECS.slice(0, 5).map(({ label, value }) => ({
    label,
    value: value(project) || "—",
  }));
}

export function normalizeHighlightItems(
  items: ProjectHighlightItem[] | undefined,
  project: Project,
): ProjectHighlightItem[] {
  const defaults = getDefaultHighlightItems(project);
  if (!Array.isArray(items) || items.length === 0) return defaults;
  const custom = items
    .map((row) => ({
      label: String(row.label ?? "").trim(),
      value: String(row.value ?? "").trim(),
    }))
    .filter((row) => row.label && row.value && !isHiddenPriceDetailLabel(row.label));
  return custom.length >= 3 ? custom.slice(0, 8) : defaults;
}

export function resolveProjectHighlights(
  project: Project,
): Array<ProjectHighlightItem & { icon: LucideIcon }> {
  const items = normalizeHighlightItems(project.highlightItems, project);
  return items.map((item, i) => ({
    ...item,
    icon: HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length] ?? IndianRupee,
  }));
}
