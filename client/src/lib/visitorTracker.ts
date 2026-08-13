import { getApiV1Url } from "@/lib/apiBase";
import { getOrCreateActivitySessionId } from "@/services/authService";

const SKIP_PREFIXES = ["/admin", "/developer"];

function shouldSkipPath(pathname: string): boolean {
  return SKIP_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Records a page view for anonymous and logged-in visitors.
 * IP and auth identity are resolved server-side from the request / JWT cookie —
 * do not send phone, name, or isAuthenticated from the client.
 */
export function trackPageVisit(pathname: string, durationSeconds = 0): void {
  try {
    if (typeof window === "undefined") return;
    const path = String(pathname || "/").slice(0, 500);
    if (shouldSkipPath(path)) return;

    const sessionId = getOrCreateActivitySessionId();
    const body = JSON.stringify({
      path,
      pageUrl: window.location.href.slice(0, 2000),
      referrer: (document.referrer || "").slice(0, 2000),
      userAgent: (navigator.userAgent || "").slice(0, 2000),
      sessionId,
      durationSeconds: Math.max(0, Math.round(durationSeconds)),
    });

    fetch(`${getApiV1Url()}/track-visit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-activity-session-id": sessionId,
      },
      body,
      credentials: "include",
      keepalive: true,
    }).catch(() => {});
  } catch {
    // never break UX
  }
}
