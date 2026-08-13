/**
 * Meta Pixel (browser) + shared event_id for CAPI deduplication.
 */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

export const META_PIXEL_ID =
  String(import.meta.env.VITE_META_PIXEL_ID || "").trim() || "1146577937590281";

export function createMetaEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export function getMetaCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

export function isMetaPixelReady(): boolean {
  return typeof window !== "undefined" && typeof window.fbq === "function";
}

/** Parse "₹ 1.09 - 1.65 Cr" → approximate INR value for Meta value optimization */
export function parsePriceRangeToValue(priceRange?: string): number | undefined {
  const raw = String(priceRange || "");
  const nums = raw.match(/[\d.]+/g);
  if (!nums?.length) return undefined;
  const first = parseFloat(nums[0]);
  if (!Number.isFinite(first)) return undefined;
  const isCrore = /cr/i.test(raw);
  return Math.round(first * (isCrore ? 10_000_000 : 1));
}

export type MetaProjectContext = {
  id?: string;
  name?: string;
  type?: string;
  area?: string;
  location?: string;
  priceRange?: string;
  sizes?: string;
  developer?: string;
};

/** Map app Project model → Meta custom_data fields */
export function projectToMetaContext(project: {
  id?: string;
  _id?: string;
  name?: string;
  type?: string;
  area?: string;
  location?: string;
  priceRange?: string;
  sizes?: string;
  developer?: string;
} | null | undefined): MetaProjectContext | undefined {
  if (!project) return undefined;
  return {
    id: String(project.id || project._id || "").trim() || undefined,
    name: project.name,
    type: project.type,
    area: project.area,
    location: project.location,
    priceRange: project.priceRange,
    sizes: project.sizes,
    developer: project.developer,
  };
}

export function buildProjectCustomData(project?: MetaProjectContext) {
  if (!project) return {};
  return {
    content_ids: project.id ? [String(project.id)] : undefined,
    content_name: project.name,
    content_type: "product",
    content_category: project.type,
    locality: project.area || project.location,
    property_type: project.type,
    project_name: project.name,
    project_id: project.id,
    budget_band: project.priceRange,
    bhk: project.sizes,
    developer: project.developer,
    value: parsePriceRangeToValue(project.priceRange),
    currency: "INR",
  };
}

export function trackMeta(
  event: string,
  params?: Record<string, unknown>,
  eventId?: string,
): void {
  if (!isMetaPixelReady()) return;
  try {
    if (eventId) {
      window.fbq!("track", event, params || {}, { eventID: eventId });
    } else {
      window.fbq!("track", event, params || {});
    }
  } catch {
    // never break UX
  }
}

export function trackMetaPageView(eventId?: string): void {
  trackMeta("PageView", {}, eventId);
}

/** Meta custom events (trackCustom) with optional deduplication */
export function trackMetaCustom(
  eventName: string,
  params?: Record<string, unknown>,
  eventId?: string,
): void {
  if (!isMetaPixelReady()) return;
  try {
    if (eventId) {
      window.fbq!("trackCustom", eventName, params || {}, { eventID: eventId });
    } else {
      window.fbq!("trackCustom", eventName, params || {});
    }
  } catch {
    // silent
  }
}
