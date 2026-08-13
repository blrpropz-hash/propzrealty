import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import BlockRenderer from "@/cms/BlockRenderer";
import { applySeo } from "@/lib/seo";
import { buildCanonicalUrl } from "@/lib/siteUrl";
import { getPublicCmsPage, type PublicCmsPage } from "@/services/cmsPageService";
import { isCmsBlocksPagesEnabled } from "@/lib/featureFlags";
import NotFound from "@/pages/NotFound";

/** Public renderer for Enterprise CMS pages at `/p/:slug`. */
export default function CmsPageView() {
  const { slug = "" } = useParams<{ slug: string }>();
  const [page, setPage] = useState<PublicCmsPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const data = isCmsBlocksPagesEnabled() ? await getPublicCmsPage(slug) : null;
      if (!cancelled) {
        setPage(data);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!page) return;
    applySeo({
      title: page.seo?.title || page.label,
      description: page.seo?.description,
      keywords: page.seo?.keywords ? page.seo.keywords.split(",").map((k) => k.trim()) : undefined,
      canonicalUrl: page.seo?.canonicalUrl || buildCanonicalUrl(`/p/${page.slug}`),
    });
  }, [page]);

  if (loading) {
    return (
      <AppPageShell>
        <div className="container flex min-h-[40vh] items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      </AppPageShell>
    );
  }

  if (!page || page.status !== "published") return <NotFound />;

  const blocks = (page.blocks || []).filter((b) => b && b.enabled !== false);

  return (
    <AppPageShell>
      <article className="pb-16 pt-8 md:pt-12">
        <div className="container max-w-4xl">
          <BlockRenderer blocks={blocks} genericOnly />
        </div>
      </article>
      <SiteFooter />
    </AppPageShell>
  );
}
