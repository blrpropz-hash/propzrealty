import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import NotFound from "@/pages/NotFound";

const SeoListingPage = lazy(() => import("@/pages/SeoListingPage"));
import { isSeoListingSlug } from "@/lib/seoListings";
import { getPublicSeoListingBySlug } from "@/services/seoListingService";

/** Last-resort matcher so SEO URLs work even if explicit routes fail to register. */
export default function SeoListingCatchAll() {
  const { pathname } = useLocation();
  const slug = pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean)[0] || "";
  const [apiMatch, setApiMatch] = useState<boolean | null>(null);

  useEffect(() => {
    if (!slug || isSeoListingSlug(slug)) {
      setApiMatch(null);
      return;
    }

    let cancelled = false;
    setApiMatch(null);
    (async () => {
      const page = await getPublicSeoListingBySlug(slug);
      if (!cancelled) setApiMatch(Boolean(page));
    })();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (slug && isSeoListingSlug(slug)) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        }
      >
        <SeoListingPage />
      </Suspense>
    );
  }

  if (apiMatch === true) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        }
      >
        <SeoListingPage />
      </Suspense>
    );
  }

  if (apiMatch === null && slug) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return <NotFound />;
}
