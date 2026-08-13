/** Detect coarse device class for lead attribution. */
export function getDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

export function getPageUrl(): string {
  if (typeof window === "undefined") return "";
  return window.location.href;
}
