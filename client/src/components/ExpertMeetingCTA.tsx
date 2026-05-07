import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { useLocation } from "react-router-dom";
import ExpertMeetingModal from "@/components/ExpertMeetingModal";
import { useCompare } from "@/contexts/CompareContext";
import { cn } from "@/lib/utils";

export default function ExpertMeetingCTA() {
  const [open, setOpen] = useState(false);
  const [showText, setShowText] = useState(true);
  const location = useLocation();
  const { compareList } = useCompare();
  const collapseTimerRef = useRef<number | null>(null);
  const introTimerRef = useRef<number | null>(null);
  const compareActive = compareList.length > 0;

  const hideOnRoute = useMemo(() => {
    const path = location.pathname || "";
    return path.startsWith("/admin") || path.startsWith("/developer");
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

  if (hideOnRoute) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onMouseEnter={expandLabel}
        onMouseLeave={() => scheduleCollapse()}
        onTouchStart={() => {
          expandLabel();
          scheduleCollapse();
        }}
        className={cn(
          "fixed z-[70] inline-flex items-center gap-2 rounded-full bg-primary px-3 py-3 text-left text-xs font-semibold leading-tight text-primary-foreground shadow-lg transition-all duration-300 ease-in-out hover:bg-primary/90 md:px-4 md:text-sm",
          compareActive
            ? "bottom-[calc(13rem+env(safe-area-inset-bottom,0px))] left-4 md:bottom-56 md:left-auto md:right-6"
            : "bottom-[calc(6rem+env(safe-area-inset-bottom,0px))] left-4 md:bottom-28 md:left-auto md:right-6",
        )}
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 transition-all duration-300 ease-in-out">
          <CalendarDays className="h-4 w-4" />
        </span>
        <span
          className={cn(
            "overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out",
            showText ? "max-w-[200px] opacity-100 md:max-w-[240px]" : "max-w-0 opacity-0",
          )}
        >
          Meet Expert
        </span>
      </button>

      <ExpertMeetingModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
