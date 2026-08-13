import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getCookieConsent, setCookieConsent } from "@/lib/cookieConsent";
import { loadDeferredAnalytics } from "@/lib/loadAnalytics";

export default function CookieConsentBanner() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getCookieConsent() === null);
  }, [location.pathname]);

  const hideOnRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/developer");

  if (!visible || hideOnRoute) return null;

  const acceptAll = () => {
    setCookieConsent("all");
    setVisible(false);
    loadDeferredAnalytics();
  };

  const essentialOnly = () => {
    setCookieConsent("essential");
    setVisible(false);
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-4 z-[110] mx-auto max-w-lg sm:inset-x-auto sm:right-6 sm:max-w-md bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] sm:bottom-6"
      role="dialog"
      aria-label="Cookie preferences"
    >
      <div className="liquid-glass-panel pointer-events-auto rounded-2xl p-4 shadow-elevated sm:p-5">
        <p className="text-xs leading-relaxed text-foreground sm:text-sm">
          We use essential cookies for sign-in and site visits. With your permission, we also use analytics cookies
          (Google Tag Manager, GA4, and Meta Pixel) to measure engagement. See our{" "}
          <Link to="/privacy-policy" className="text-primary underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={essentialOnly}
            className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted sm:text-sm"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={acceptAll}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 sm:text-sm"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </div>
  );
}
