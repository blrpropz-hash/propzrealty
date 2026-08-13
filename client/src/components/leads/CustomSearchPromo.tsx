import { lazy, Suspense, useEffect, useState } from "react";
import { Search, X, ChevronUp } from "lucide-react";
import { useLocation } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { getCustomSearchYoutubeEmbedUrl } from "@/lib/customSearchVideo";
import { cn } from "@/lib/utils";

const LeadCaptureForm = lazy(() => import("@/components/leads/LeadCaptureForm"));

const COLLAPSED_KEY = "propz_custom_search_widget_collapsed";

/**
 * Floating Custom Search widget (not a modal).
 * - After scroll past hero → expands once as a promo card
 * - User can minimize to a pill; widget stays available (always floating)
 * - No backdrop — page stays fully usable
 */
export default function CustomSearchPromo() {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const [unlocked, setUnlocked] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const embedUrl = getCustomSearchYoutubeEmbedUrl();

  useEffect(() => {
    if (!isHome) {
      setUnlocked(false);
      return;
    }

    try {
      const collapsed = sessionStorage.getItem(COLLAPSED_KEY) === "1";
      if (collapsed) setExpanded(false);
    } catch {
      // ignore
    }

    let armed = false;
    const pastHero = () => {
      const hero = document.querySelector('[aria-label="Homepage banners"]') as HTMLElement | null;
      if (hero) return hero.getBoundingClientRect().bottom < 72;
      return window.scrollY > Math.min(window.innerHeight * 0.4, 380);
    };

    const onScroll = () => {
      if (armed) return;
      if (!pastHero()) return;
      armed = true;
      setUnlocked(true);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome, location.key]);

  const minimize = () => {
    setExpanded(false);
    try {
      sessionStorage.setItem(COLLAPSED_KEY, "1");
    } catch {
      // ignore
    }
  };

  const expand = () => {
    setExpanded(true);
    try {
      sessionStorage.removeItem(COLLAPSED_KEY);
    } catch {
      // ignore
    }
  };

  if (!isHome || !unlocked) return null;

  /* Desktop only — mobile uses nav search icon */
  const dockBase =
    "fixed z-[55] right-5 bottom-6 hidden";

  /* Collapsed pill — desktop only */
  if (!expanded) {
    return (
      <button
        type="button"
        onClick={expand}
        className={cn(
          dockBase,
          "md:inline-flex items-center gap-2 rounded-full border border-luxury-primary/25 bg-luxury-primary px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-luxury-primary-hover",
        )}
        aria-label="Open Custom Search"
      >
        <Search className="h-3.5 w-3.5" aria-hidden />
        Custom Search
        <ChevronUp className="h-3.5 w-3.5 opacity-80" aria-hidden />
      </button>
    );
  }

  /* Expanded floating card — promo look, no overlay */
  return (
    <aside
      className={cn(
        dockBase,
        "md:flex w-[300px] flex-col overflow-hidden rounded-2xl border border-luxury-border bg-white shadow-[0_12px_40px_rgba(43,33,29,0.18)]",
      )}
      aria-label="Custom Search"
    >
      <div className="relative shrink-0 bg-[#1a1a1a]">
        <div className="relative aspect-video w-full overflow-hidden">
          <iframe
            title="Custom Search video"
            src={embedUrl}
            className="absolute inset-0 h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <button
          type="button"
          onClick={minimize}
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/70"
          aria-label="Minimize Custom Search"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>

      <div className="border-b border-luxury-border/70 bg-luxury-bg px-3 py-2">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-accent">
          <Search className="h-3 w-3" aria-hidden />
          Custom Search
        </p>
        <h3 className="mt-0.5 font-display text-[15px] font-semibold leading-snug text-luxury-heading">
          Find your perfect match
        </h3>
        <p className="mt-0.5 text-[11px] leading-snug text-luxury-muted">
          Tell us your budget — we shortlist homes for you.
        </p>
      </div>

      <div className="max-h-[280px] overflow-y-auto px-3 py-2.5 md:max-h-[300px]">
        <Suspense
          fallback={
            <div className="flex h-16 items-center justify-center">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-luxury-primary border-t-transparent" />
            </div>
          }
        >
          <LeadCaptureForm
            compact
            context={{
              leadSource: "Homepage Floating - Custom Search",
              pageType: "home",
              projectInterested: "WhyPropz Custom Search",
              submitLabel: "Find My Property",
              successMessage: "Our Property Expert will contact you shortly.",
            }}
            onSuccess={() => {
              minimize();
              toast({
                title: "Request received",
                description: "Our Property Expert will contact you shortly.",
              });
            }}
          />
        </Suspense>
      </div>
    </aside>
  );
}
