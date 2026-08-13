import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackPageVisit } from "@/lib/visitorTracker";

/**
 * Logs each public page view (guest + logged-in) with IP captured on the server.
 */
export default function VisitorRouteTracker() {
  const location = useLocation();
  const enteredAtRef = useRef(Date.now());
  const lastPathRef = useRef(location.pathname);

  useEffect(() => {
    const now = Date.now();
    const previousPath = lastPathRef.current;
    const durationSec = (now - enteredAtRef.current) / 1000;

    if (previousPath !== location.pathname) {
      if (previousPath) {
        trackPageVisit(previousPath, durationSec);
      } else {
        // First page in this tab — one view event (no duplicate zero-duration ping).
        trackPageVisit(location.pathname, 0);
      }
    }

    enteredAtRef.current = now;
    lastPathRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    const flush = () => {
      const durationSec = (Date.now() - enteredAtRef.current) / 1000;
      trackPageVisit(lastPathRef.current, durationSec);
    };

    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };

    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  return null;
}
