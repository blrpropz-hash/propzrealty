import { getApiV1Url } from "@/lib/apiBase";

export type CtaType = "call" | "whatsapp" | "book-visit" | "chatbot" | "other";

interface TrackCtaOptions {
  ctaType: CtaType;
  /** Project name or identifier (optional) */
  project?: string;
  /** Phone number — pass explicitly for guest users (from a form), auto-read for logged-in users */
  phone?: string;
}

const getLoggedInPhone = (): string => {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
    if (!raw) return "";
    const user = JSON.parse(raw) as { phone?: string; role?: string };
    if (user.role === "admin") return "";
    return String(user.phone || "").replace(/\D/g, "").slice(0, 15);
  } catch {
    return "";
  }
};

/**
 * Fire-and-forget CTA tracking. Uses fetch with keepalive so it survives page navigations.
 * Never throws — tracking must never break the user's action.
 */
export function trackCta({ ctaType, project, phone: explicitPhone }: TrackCtaOptions): void {
  try {
    const url = `${getApiV1Url()}/track-call`;
    const resolvedPhone = explicitPhone
      ? String(explicitPhone).replace(/\D/g, "").slice(0, 15)
      : getLoggedInPhone();
    const body = JSON.stringify({
      ctaType,
      project: project || "",
      phone: resolvedPhone,
      time: new Date().toISOString(),
      pageUrl: typeof window !== "undefined" ? window.location.href : "",
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
    });

    // keepalive: true survives navigation/tab close
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // tracking never crashes the app
  }
}
