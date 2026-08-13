import { useEffect, useMemo, useState } from "react";
import {
  getSeoListingsGroupedByLocality,
  type SeoListingConfig,
} from "@/lib/seoListings";
import { getPublicSeoListings } from "@/services/seoListingService";

/**
 * Category links that have at least one matching project (server-filtered).
 * Falls back to empty groups while loading / on error (no empty stubs shown).
 */
export function useNonEmptySeoListingGroups() {
  const [listings, setListings] = useState<SeoListingConfig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getPublicSeoListings();
        if (!cancelled) setListings(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setListings([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => getSeoListingsGroupedByLocality(listings), [listings]);

  return { groups, listings, loading };
}
