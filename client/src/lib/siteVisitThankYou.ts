/** Single URL for ad platform conversion rules (e.g. Meta "URL contains"). */
export const SITE_VISIT_THANK_YOU_PATH = "/thank-you";

const SESSION_KEY = "propz_site_visit_booking_ok";

export function markSiteVisitBookingComplete(): void {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Ignore storage failures (private mode, quota, etc.)
  }
}

/** Returns true once per successful booking handoff, then clears the marker. */
export function consumeSiteVisitBookingMarker(): boolean {
  try {
    const markerValue = sessionStorage.getItem(SESSION_KEY);
    if (markerValue !== "1") return false;
    sessionStorage.removeItem(SESSION_KEY);
    return true;
  } catch {
    return false;
  }
}
