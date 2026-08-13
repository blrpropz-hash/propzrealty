import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { applySeo } from "@/lib/seo";
import { buildCanonicalUrl } from "@/lib/siteUrl";
import { getStoredUser } from "@/services/authService";
import {
  getPublicStaticPage,
  getStaticPageDraftPreview,
  type StaticPageContent,
  type StaticPageKey,
  type StaticPagePublic,
} from "@/services/staticPageService";

export function useStaticPage(key: StaticPageKey) {
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState<StaticPagePublic | null>(null);
  const [loading, setLoading] = useState(true);
  const isDraftPreview = searchParams.get("page_preview") === "1" || searchParams.get("preview") === "1";

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const load = async () => {
      try {
        if (isDraftPreview && getStoredUser()?.role === "admin") {
          const draft = await getStaticPageDraftPreview(key);
          if (!cancelled) setPage(draft);
          return;
        }
        const published = await getPublicStaticPage(key);
        if (!cancelled) setPage(published);
      } catch {
        if (!cancelled) setPage(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [key, isDraftPreview]);

  useEffect(() => {
    const content = page?.content;
    if (!content) return;
    const canonical =
      content.canonicalUrl ||
      (page?.path ? buildCanonicalUrl(page.path) : undefined);
    applySeo({
      title: content.seoTitle || content.title,
      description: content.seoDescription || content.subtitle,
      ogImage: content.ogImage || content.heroImageUrl || undefined,
      canonicalUrl: canonical,
      robots: content.noindex ? "noindex, nofollow" : undefined,
    });
  }, [page]);

  return {
    page,
    content: page?.content as StaticPageContent | undefined,
    layoutMode: page?.layoutMode,
    blocks: page?.blocks,
    loading,
    isDraftPreview: Boolean(isDraftPreview && page?.isDraftPreview),
  };
}
