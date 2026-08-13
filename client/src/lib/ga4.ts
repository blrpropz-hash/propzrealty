import { hasAnalyticsConsent } from "@/lib/cookieConsent";

/** Propz Realty GA4 property. Override with VITE_GA4_MEASUREMENT_ID if needed. */
export const GA4_MEASUREMENT_ID =
  (import.meta.env.VITE_GA4_MEASUREMENT_ID || "G-C3V6CYMQEX").trim();

type GtagFn = (...args: unknown[]) => void;

function ensureGtag(): GtagFn | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & { dataLayer?: unknown[]; gtag?: GtagFn };
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) {
    w.gtag = function gtag(...args: unknown[]) {
      w.dataLayer!.push(args);
    };
  }
  return w.gtag;
}

/** Inject gtag.js + config. Call only after analytics consent. */
export function initGa4(): void {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;
  if (!GA4_MEASUREMENT_ID.startsWith("G-")) return;

  const flag = "__propzGa4Loaded";
  if ((window as unknown as Record<string, boolean>)[flag]) return;
  (window as unknown as Record<string, boolean>)[flag] = true;

  const gtag = ensureGtag();
  if (!gtag) return;

  gtag("js", new Date());
  gtag("config", GA4_MEASUREMENT_ID, {
    send_page_view: false,
    anonymize_ip: true,
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  // Initial hit (SPA route tracker may have run before gtag existed).
  trackGa4PageView();
}

/** SPA route page_view (MetaRouteTracker / history changes). */
export function trackGa4PageView(path?: string): void {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;
  const gtag = (window as Window & { gtag?: GtagFn }).gtag;
  if (!gtag || !GA4_MEASUREMENT_ID.startsWith("G-")) return;

  const pagePath = path ?? `${window.location.pathname}${window.location.search}`;
  gtag("event", "page_view", {
    page_path: pagePath,
    page_title: document.title,
    page_location: window.location.href,
  });
}
