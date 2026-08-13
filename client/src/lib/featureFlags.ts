/**
 * When `VITE_ALLOW_OTP_BYPASS=true`, some marketing flows may skip OTP (not recommended).
 * Never enabled in production builds regardless of env.
 */
export function isOtpBypassEnabled(): boolean {
  if (import.meta.env.PROD) return false;
  return import.meta.env.VITE_ALLOW_OTP_BYPASS === "true";
}

/** Sticky compare promo on project pages. Hidden for now — set `VITE_COMPARE_PROMO=true` to re-enable. */
export function isComparePromoEnabled(): boolean {
  return import.meta.env.VITE_COMPARE_PROMO === "true";
}

/** Enterprise CMS blocks mode for project pages — defaults on. Set `VITE_CMS_BLOCKS_PROJECTS=false` to disable. */
export function isCmsBlocksProjectsEnabled(): boolean {
  return import.meta.env.VITE_CMS_BLOCKS_PROJECTS !== "false";
}

/** Enterprise CMS blocks mode for standalone pages (`/p/:slug`) — defaults on. Set `VITE_CMS_BLOCKS_PAGES=false` to disable. */
export function isCmsBlocksPagesEnabled(): boolean {
  return import.meta.env.VITE_CMS_BLOCKS_PAGES !== "false";
}
