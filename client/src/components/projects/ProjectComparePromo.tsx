import { useCallback, useEffect, useMemo, useState } from "react";
import { GitCompareArrows, Sparkles, X } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import { trackCta } from "@/lib/ctaTracker";
import type { Project } from "@/services/projectService";
import { scrollToProjectSection } from "@/lib/inPageNav";

type Props = {
  project: Pick<Project, "id" | "name" | "slug" | "area">;
  isInCompare: boolean;
  compareCount: number;
  onToggleCompare: () => void;
};

function sessionKey(projectId: string) {
  return `propz-compare-promo-${projectId}`;
}

function isPaidTraffic(searchParams: URLSearchParams) {
  if (searchParams.get("gclid") || searchParams.get("fbclid")) return true;
  const medium = (searchParams.get("utm_medium") || "").toLowerCase();
  const source = (searchParams.get("utm_source") || "").toLowerCase();
  return (
    /cpc|ppc|paid|social|display|ads?/.test(medium) ||
    /facebook|meta|google|instagram|linkedin/.test(source)
  );
}

export default function ProjectComparePromo({
  project,
  isInCompare,
  compareCount,
  onToggleCompare,
}: Props) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const fromAd = useMemo(() => isPaidTraffic(searchParams), [searchParams]);

  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const stored = sessionStorage.getItem(sessionKey(project.id));
    if (stored === "dismissed") return undefined;
    if (stored === "minimized") {
      setOpen(true);
      setMinimized(true);
      return undefined;
    }

    const delayMs = 3000;
    const timer = window.setTimeout(() => setOpen(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [project.id]);

  const dismiss = useCallback(() => {
    sessionStorage.setItem(sessionKey(project.id), "dismissed");
    setOpen(false);
    setMinimized(false);
  }, [project.id]);

  const minimize = useCallback(() => {
    sessionStorage.setItem(sessionKey(project.id), "minimized");
    setMinimized(true);
  }, [project.id]);

  const reopen = useCallback(() => {
    setMinimized(false);
  }, []);

  const handlePrimary = useCallback(() => {
    trackCta({ ctaType: "other", project: `${project.name} — compare promo` });
    if (compareCount >= 2) {
      navigate("/compare");
      return;
    }
    if (!isInCompare) onToggleCompare();
    scrollToProjectSection("similar-projects");
  }, [compareCount, isInCompare, navigate, onToggleCompare, project.name]);

  if (!open) return null;

  if (minimized) {
    return (
      <button
        type="button"
        onClick={reopen}
        className="liquid-glass-pill fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] right-3 z-[56] flex items-center gap-2 rounded-full border border-white/50 px-3.5 py-2.5 shadow-elevated transition-transform hover:scale-[1.02] md:bottom-6 md:right-5"
        aria-label="Open Propz compare tip"
      >
        <GitCompareArrows className="h-4 w-4 text-primary" />
        <span className="text-[11px] font-bold uppercase tracking-wide text-primary">Compare</span>
      </button>
    );
  }

  const readyToCompare = compareCount >= 2;
  const addedOnly = isInCompare && compareCount < 2;

  return (
    <aside
      className={cn(
        "fixed z-[56] w-[min(20rem,calc(100vw-1.5rem))] animate-fade-in",
        "bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2",
        "md:bottom-6 md:left-auto md:right-5 md:translate-x-0 md:w-[20rem]",
      )}
      role="dialog"
      aria-label="Propz compare promotion"
    >
      <div className="liquid-glass-panel overflow-hidden rounded-2xl shadow-elevated">
        <div className="flex items-start justify-between gap-2 border-b border-border/40 bg-primary/5 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <GitCompareArrows className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                {fromAd ? "Propz for smart buyers" : "Propz tip"}
              </p>
              <p className="text-sm font-semibold leading-snug text-foreground">Compare before you decide</p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-4 py-3.5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {fromAd
              ? "You landed on a verified listing. Add this project plus one more — compare price, possession, and amenities side-by-side. Free on Propz."
              : "Add 2–3 projects and compare price, possession, and specs in one view — no brokerage on listed homes."}
          </p>

          <ul className="space-y-1.5 text-[11px] text-foreground/90">
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Side-by-side price &amp; possession check</span>
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Expert insights after you compare</span>
            </li>
          </ul>

          <div className="flex flex-col gap-2 pt-0.5">
            <button
              type="button"
              onClick={handlePrimary}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              {readyToCompare
                ? "Compare now"
                : addedOnly
                  ? "Add one more project"
                  : "Add to compare"}
            </button>
            <div className="flex items-center justify-between gap-2">
              <Link
                to="/why-propz"
                className="text-[11px] font-semibold text-primary underline underline-offset-2"
                onClick={() => trackCta({ ctaType: "other", project: `${project.name} — why propz promo` })}
              >
                Why Propz?
              </Link>
              <button
                type="button"
                onClick={minimize}
                className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                Minimize
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
