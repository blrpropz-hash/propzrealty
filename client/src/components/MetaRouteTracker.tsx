import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackGa4PageView } from "@/lib/ga4";
import { createMetaEventId, trackMetaPageView } from "@/lib/metaPixel";
import { relayMetaEvent } from "@/lib/metaCapiRelay";
import { trackPageEngagementMeta, trackUserInterestMeta } from "@/lib/metaEvents";
import {
  parsePathInterest,
  profileToMetaCustomData,
  recordPageEngagement,
  setMetaPathInterest,
} from "@/lib/metaPageInterest";

/**
 * SPA tracking: GA4 + Meta PageView on enter; Meta PageEngagement + UserInterest on exit.
 */
export default function MetaRouteTracker() {
  const location = useLocation();
  const enteredAtRef = useRef<number>(Date.now());
  const lastPathRef = useRef<string>(location.pathname);
  const lastUserInterestTierRef = useRef<string>("cold");

  useEffect(() => {
    const now = Date.now();
    const previousPath = lastPathRef.current;
    const durationMs = now - enteredAtRef.current;

    if (previousPath !== location.pathname) {
      const engagement = recordPageEngagement(previousPath, durationMs);
      if (engagement) {
        trackPageEngagementMeta(engagement);
        const tier = String(profileToMetaCustomData(engagement.profile).engagement_tier || "cold");
        if ((tier === "warm" || tier === "hot") && tier !== lastUserInterestTierRef.current) {
          trackUserInterestMeta(engagement.profile);
          lastUserInterestTierRef.current = tier;
        }
      }
    }

    enteredAtRef.current = now;
    lastPathRef.current = location.pathname;
    setMetaPathInterest(parsePathInterest(location.pathname));

    const pagePath = `${location.pathname}${location.search}`;
    trackGa4PageView(pagePath);

    const eventId = createMetaEventId();
    const pathInterest = parsePathInterest(location.pathname);
    trackMetaPageView(eventId);
    relayMetaEvent({
      eventName: "PageView",
      eventId,
      customData: {
        path: location.pathname,
        page_type: pathInterest.pageType,
        interest_locality: pathInterest.locality,
        interest_bhk: pathInterest.bhk,
        property_type: pathInterest.propertyType,
      },
    });
  }, [location.pathname, location.search]);

  useEffect(() => {
    const flushEngagement = () => {
      const engagement = recordPageEngagement(lastPathRef.current, Date.now() - enteredAtRef.current);
      if (engagement) trackPageEngagementMeta(engagement);
    };

    const onVisibilityHidden = () => {
      if (document.visibilityState === "hidden") flushEngagement();
    };

    document.addEventListener("visibilitychange", onVisibilityHidden);
    window.addEventListener("pagehide", flushEngagement);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityHidden);
      window.removeEventListener("pagehide", flushEngagement);
    };
  }, []);

  return null;
}
