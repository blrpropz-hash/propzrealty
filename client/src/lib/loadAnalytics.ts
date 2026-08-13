/** Load GTM + GA4 + Meta Pixel after Accept analytics (deferred for LCP/FCP). */
import { hasAnalyticsConsent } from "@/lib/cookieConsent";
import { initGa4 } from "@/lib/ga4";
import { META_PIXEL_ID } from "@/lib/metaPixel";

export function loadDeferredAnalytics() {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;
  const flag = "__propzAnalyticsLoaded";
  if ((window as unknown as Record<string, boolean>)[flag]) return;
  (window as unknown as Record<string, boolean>)[flag] = true;

  const w = window as Window & { dataLayer?: Record<string, unknown>[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const gtm = document.createElement("script");
  gtm.async = true;
  gtm.src = "https://www.googletagmanager.com/gtm.js?id=GTM-PDVHFGDF";
  document.head.appendChild(gtm);

  initGa4();

  const n = (window as Window & { fbq?: (...args: unknown[]) => void; _fbq?: unknown }).fbq;
  if (!n) {
    const q = function (...args: unknown[]) {
      if ((q as { callMethod?: (...a: unknown[]) => void }).callMethod) {
        (q as { callMethod: (...a: unknown[]) => void }).callMethod(...args);
      } else {
        (q as { queue: unknown[][] }).queue.push(args);
      }
    } as {
      (...args: unknown[]): void;
      callMethod?: (...a: unknown[]) => void;
      queue: unknown[][];
      loaded: boolean;
      version: string;
    };
    q.queue = [];
    q.loaded = true;
    q.version = "2.0";
    (window as Window & { fbq?: typeof q; _fbq?: typeof q }).fbq = q;
    (window as Window & { _fbq?: typeof q })._fbq = q;
  }

  const pixel = document.createElement("script");
  pixel.async = true;
  pixel.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(pixel);

  (window as Window & { fbq?: (...args: unknown[]) => void }).fbq?.("init", META_PIXEL_ID);
}

/** Defer third-party tags until idle, interaction, or a long fallback (PageSpeed-friendly). */
export function scheduleDeferredAnalytics() {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;
  const flag = "__propzAnalyticsScheduled";
  if ((window as unknown as Record<string, boolean>)[flag]) return;
  (window as unknown as Record<string, boolean>)[flag] = true;

  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    loadDeferredAnalytics();
  };

  const opts: AddEventListenerOptions = { passive: true, once: true };
  window.addEventListener("scroll", load, opts);
  window.addEventListener("pointerdown", load, opts);
  window.addEventListener("keydown", load, opts);
  window.addEventListener("touchstart", load, opts);
  // Fallback for passive visitors — after PageSpeed/Lighthouse measurement window.
  window.setTimeout(load, 30000);
}
