import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GitCompareArrows } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useCompare } from "@/contexts/CompareContext";
import { cn } from "@/lib/utils";

/**
 * Floating Compare CTA — replaces the old Meet Expert FAB.
 * Meet Expert lives in the home mobile footer instead.
 */
export default function ExpertMeetingCTA() {
  const [showText, setShowText] = useState(true);
  const location = useLocation();
  const { compareList } = useCompare();
  const collapseTimerRef = useRef<number | null>(null);
  const introTimerRef = useRef<number | null>(null);
  const compareActive = compareList.length > 0;
  const isProjectDetail = /^\/projects\/[^/]+\/.+/.test(location.pathname || "");
  const isHome = location.pathname === "/";

  const hideOnRoute = useMemo(() => {
    const path = location.pathname || "";
    if (path.startsWith("/admin") || path.startsWith("/developer")) return true;
    return /^\/projects\/[^/]+(\/|$)/.test(path);
  }, [location.pathname]);

  const clearCollapseTimer = useCallback(() => {
    if (collapseTimerRef.current != null) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  }, []);

  const scheduleCollapse = useCallback(() => {
    clearCollapseTimer();
    collapseTimerRef.current = window.setTimeout(() => {
      setShowText(false);
      collapseTimerRef.current = null;
    }, 3000);
  }, [clearCollapseTimer]);

  const expandLabel = useCallback(() => {
    if (introTimerRef.current != null) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    clearCollapseTimer();
    setShowText(true);
  }, [clearCollapseTimer]);

  useEffect(() => {
    introTimerRef.current = window.setTimeout(() => {
      setShowText(false);
      introTimerRef.current = null;
    }, 4000);
    return () => {
      if (introTimerRef.current != null) {
        window.clearTimeout(introTimerRef.current);
        introTimerRef.current = null;
      }
      clearCollapseTimer();
    };
  }, [clearCollapseTimer]);

  if (hideOnRoute || isHome) return null;

  return (
    <Link
      to="/compare"
      onMouseEnter={expandLabel}
      onMouseLeave={() => scheduleCollapse()}
      onTouchStart={() => {
        expandLabel();
        scheduleCollapse();
      }}
      aria-label="Compare projects"
      className={cn(
        "fixed left-4 z-[70] inline-flex items-center gap-2 rounded-full bg-primary px-3 py-3 text-left text-xs font-semibold leading-tight text-primary-foreground shadow-lg transition-all duration-300 ease-in-out hover:bg-primary/90 md:px-4 md:text-sm md:left-auto md:right-6",
        compareActive
          ? isProjectDetail
            ? "bottom-[calc(11rem+env(safe-area-inset-bottom,0px))] md:bottom-56"
            : "bottom-[calc(10.5rem+env(safe-area-inset-bottom,0px))] md:bottom-56"
          : isProjectDetail
            ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-28"
            : isHome
              ? "bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:bottom-28"
              : "bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] md:bottom-28",
      )}
    >
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 transition-all duration-300 ease-in-out">
        <GitCompareArrows className="h-4 w-4" />
      </span>
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out",
          showText ? "max-w-[200px] opacity-100 md:max-w-[240px]" : "max-w-0 opacity-0",
        )}
      >
        Compare{compareActive ? ` (${compareList.length})` : ""}
      </span>
    </Link>
  );
}
