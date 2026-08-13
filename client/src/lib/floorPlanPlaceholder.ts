import floorPlanPlaceholderUrl from "@/assets/floor-plan-placeholder.webp";

/** Bundled teaser used only when a unit has no floorPlanUrl. */
export const FLOOR_PLAN_PLACEHOLDER_SRC = floorPlanPlaceholderUrl;

/**
 * Blur only when there is no real floor-plan image (placeholder teaser).
 * Real uploaded plans display at full quality.
 * @deprecated Prefer blurWhenMissingPlanImage() — kept for call-site migration.
 */
export const FLOOR_PLANS_BLURRED = false;

/** True when we should obscure the image (no authentic plan URL). */
export function shouldBlurFloorPlanImage(floorPlanUrl?: string | null): boolean {
  return !String(floorPlanUrl || "").trim();
}
