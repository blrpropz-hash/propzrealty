import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, GitCompareArrows, X } from "lucide-react";
import { useCompare } from "@/contexts/CompareContext";
import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

/** Project detail uses a taller sticky CTA bar than the global mobile contact bar. */
function isProjectDetailPath(pathname: string) {
  return /^\/projects\/[^/]+\/.+/.test(pathname);
}

function mobileBarOffset(pathname: string) {
  if (pathname === "/compare") return "3.75rem";
  return isProjectDetailPath(pathname) ? "4.75rem" : "3.75rem";
}

export default function CompareBar() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isOnComparePage = pathname === "/compare";
  const [expanded, setExpanded] = useState(!isOnComparePage);
  const mobileBarHeight = mobileBarOffset(pathname);

  useEffect(() => {
    setExpanded(!isOnComparePage);
  }, [isOnComparePage]);

  if (compareList.length === 0) return null;

  const bottomStyle = {
    bottom: `calc(${mobileBarHeight} + env(safe-area-inset-bottom, 0px))`,
  } as const;

  if (isOnComparePage && !expanded) {
    return (
      <div
        className="fixed inset-x-3 z-50 md:bottom-5 md:left-auto md:right-5 md:w-auto"
        style={bottomStyle}
      >
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="liquid-glass-pill mx-auto flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl px-3 py-2.5 shadow-elevated md:mx-0 md:w-auto md:min-w-[220px]"
          aria-expanded={false}
          aria-label={`Compare tray, ${compareList.length} projects selected. Tap to expand.`}
        >
          <span className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <GitCompareArrows className="h-4 w-4" />
            </span>
            <span className="truncate">
              {compareList.length} compared
            </span>
          </span>
          <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-x-3 z-50 md:bottom-5 md:left-auto md:right-5 md:w-[380px]"
      style={bottomStyle}
    >
      <div
        className={cn(
          "overflow-hidden rounded-2xl border border-border/60 bg-background/95 shadow-[0_16px_40px_-18px_rgba(0,0,0,0.38)] backdrop-blur-xl",
          isOnComparePage && "max-h-[min(42vh,320px)]",
        )}
      >
        <div className="flex items-center justify-between border-b border-border/50 px-4 py-2.5">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
            <GitCompareArrows className="h-4 w-4 text-primary" />
            Compare ({compareList.length}/3)
          </p>
          <div className="flex items-center gap-2">
            {isOnComparePage ? (
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Minimize compare tray"
              >
                Minimize
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={clearCompare}
              className="text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              Clear all
            </button>
          </div>
        </div>

        <div
          className={cn(
            "space-y-2 overflow-y-auto px-4 py-2.5",
            isOnComparePage ? "max-h-28" : "max-h-40",
          )}
        >
          {compareList.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-border/60 bg-card px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">{p.location}</p>
              </div>
              <button
                type="button"
                onClick={() => removeFromCompare(p.id)}
                className="ml-3 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label={`Remove ${p.name} from compare`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {!isOnComparePage ? (
          <div className="border-t border-border/50 px-4 py-2.5">
            <button
              type="button"
              onClick={() => navigate("/compare")}
              disabled={compareList.length < 2}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Compare Now
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
