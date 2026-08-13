import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import NotFound from "@/pages/NotFound";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { BlogPostMeta } from "@/components/blog/BlogPostMeta";
import { BlogContent } from "@/lib/blogContent";
import BlockRenderer from "@/cms/BlockRenderer";
import { estimateReadMinutes, formatBlogDate } from "@/lib/blogUi";
import { blogFeaturedImage } from "@/lib/blogImages";
import { fetchBlogProjectImage } from "@/lib/blogProjectImage";
import { applyJsonLd, applySeo } from "@/lib/seo";
import { getPublicBlogPostBySlug, type BlogPost } from "@/services/blogService";
import { processImageSrc } from "@/lib/imageUtils";

export default function BlogPostPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [projectImage, setProjectImage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const data = await getPublicBlogPostBySlug(slug);
      if (cancelled) return;
      setPost(data);
      if (data?.projectSlug) {
        const img = await fetchBlogProjectImage(data.projectSlug);
        if (!cancelled) setProjectImage(img);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!post) return;
    const hero = blogFeaturedImage(post, projectImage);
    const canonical = `https://propzrealty.in/blog/${post.slug}`;
    applySeo({
      title: post.seoTitle || post.title,
      description: post.seoDescription || post.excerpt,
      keywords: post.seoKeywords ? post.seoKeywords.split(",").map((k) => k.trim()) : undefined,
      canonicalUrl: canonical,
    });
    applyJsonLd("blog-article", {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      author: { "@type": "Person", name: post.author || "Propz Realty" },
      publisher: { "@type": "Organization", name: "Propz Realty" },
      url: canonical,
      datePublished: post.publishedAt,
      image: hero || undefined,
      mainEntityOfPage: canonical,
    });
    return () => applyJsonLd("blog-article", null);
  }, [post, projectImage]);

  if (loading) {
    return (
      <AppPageShell>
        <div className="container flex min-h-[40vh] items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      </AppPageShell>
    );
  }

  if (!post) return <NotFound />;

  const hero = blogFeaturedImage(post, projectImage);
  const readMin = estimateReadMinutes(post.content, post.excerpt);
  const published = formatBlogDate(post.publishedAt);
  const projectPath = post.projectUrl ? post.projectUrl.replace(/^https?:\/\/[^/]+/, "") : "";

  return (
    <AppPageShell>
      <article className="pb-28 md:pb-14">
        <div className="container max-w-3xl py-8 md:py-12">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to blog
          </Link>

          <header className="mt-8">
            <BlogPostMeta author={post.author} published={published} readMin={readMin} className="mb-4" />
            <h1 className="font-display text-3xl font-bold leading-tight text-foreground md:text-[2.35rem]">
              {post.title}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{post.excerpt}</p>
          </header>

          {hero ? (
            <div className="mt-8 overflow-hidden rounded-2xl border border-border/50 shadow-card">
              <img
                src={processImageSrc(hero) || hero}
                alt={post.title}
                className="aspect-[16/10] w-full object-cover"
                loading="eager"
                decoding="async"
              />
            </div>
          ) : null}

          <div className="mt-10">
            {post.bodyMode === "blocks" && post.bodyBlocks?.length ? (
              <BlockRenderer blocks={post.bodyBlocks.filter((b) => b && b.enabled !== false)} genericOnly />
            ) : (
              <BlogContent content={post.content || ""} />
            )}
          </div>

          {projectPath ? (
            <div className="mt-12 rounded-2xl border border-border/50 bg-card p-6 shadow-card md:flex md:items-center md:justify-between md:gap-6">
              <div>
                <p className="font-display text-lg font-bold text-foreground">Related project</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Floor plans, photos, amenities, and site visit booking.
                </p>
              </div>
              <Link
                to={projectPath}
                className="mt-4 inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground md:mt-0"
              >
                View project
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          ) : null}
        </div>
      </article>
      <SiteFooter />
    </AppPageShell>
  );
}
