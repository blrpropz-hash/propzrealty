import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { applySeo } from "@/lib/seo";
import {
  formatBlogDate,
  groupBlogPostsByLocality,
  localitySlugId,
} from "@/lib/blogUi";
import { blogCardImage } from "@/lib/blogImages";
import { fetchBlogProjectImagesForPosts } from "@/lib/blogProjectImage";
import { getPublicBlogPosts, type BlogPost } from "@/services/blogService";
import { getProjects, type Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";

function PostCover({
  post,
  projectImage,
}: {
  post: BlogPost;
  projectImage?: string;
}) {
  const src = blogCardImage(post, projectImage);
  if (!src) {
    return (
      <div className="aspect-[16/10] w-full bg-gradient-to-br from-luxury-primary/20 via-luxury-accent/15 to-luxury-bg" />
    );
  }
  return (
    <img
      src={processImageSrc(src) || src}
      alt=""
      className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      loading="lazy"
      decoding="async"
    />
  );
}

export default function Blog() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectImages, setProjectImages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    applySeo({
      title: "Blog | Property Guides by Locality | Propz Realty",
      description:
        "Browse Propz Realty blog articles by Bengaluru locality — Whitefield, Sarjapur Road, North Bangalore, and more.",
      keywords: ["Bengaluru real estate blog", "property reviews by locality", "Propz Realty blog"],
      canonicalUrl: "https://propzrealty.in/blog",
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [blogPosts, projectList] = await Promise.all([
          getPublicBlogPosts(),
          getProjects().catch(() => []),
        ]);
        if (cancelled) return;
        setPosts(blogPosts);
        setProjects(projectList);
        const images = await fetchBlogProjectImagesForPosts(blogPosts);
        if (!cancelled) setProjectImages(images);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const projectsBySlug = useMemo(() => {
    const map = new Map<string, Project>();
    for (const project of projects) {
      const slug = String(project.slug || "").trim().toLowerCase();
      if (slug) map.set(slug, project);
      const id = String(project.id || project._id || "").trim().toLowerCase();
      if (id) map.set(id, project);
    }
    return map;
  }, [projects]);

  const groups = useMemo(
    () => groupBlogPostsByLocality(posts, projectsBySlug),
    [posts, projectsBySlug],
  );

  return (
    <div className="min-h-screen bg-luxury-bg text-luxury-body">
      <main className="container pb-24 pt-10 md:pb-14 md:pt-14">
        <header className="mb-8 max-w-3xl md:mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-luxury-accent">Blog</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-luxury-heading md:text-4xl">
            Guides by locality
          </h1>
          <p className="mt-3 text-base leading-relaxed text-luxury-body md:text-lg">
            Property reviews and buyer tips grouped by Bengaluru micro-market.
          </p>
        </header>

        {loading ? (
          <div className="flex min-h-[24vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-luxury-primary border-t-transparent" />
          </div>
        ) : groups.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-luxury-border bg-white/70 px-6 py-12 text-center text-sm text-luxury-muted">
            No posts yet.{" "}
            <Link to="/projects" className="font-semibold text-luxury-primary hover:underline">
              Browse projects
            </Link>
            .
          </p>
        ) : (
          <>
            <nav
              aria-label="Jump to locality"
              className="mb-8 rounded-2xl border border-luxury-border bg-white p-4 shadow-luxury-soft md:mb-12 md:p-6"
            >
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-luxury-primary">
                Jump to locality
              </p>
              <ul className="flex flex-wrap gap-2">
                {groups.map((group) => (
                  <li key={group.area}>
                    <a
                      href={`#blog-locality-${localitySlugId(group.area)}`}
                      className="inline-flex rounded-full border border-luxury-border bg-luxury-bg px-3 py-1.5 text-sm font-medium text-luxury-heading transition-colors hover:border-luxury-primary/40 hover:text-luxury-primary"
                    >
                      {group.area}
                      <span className="ml-1.5 tabular-nums text-luxury-muted">{group.posts.length}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="space-y-10 md:space-y-14">
              {groups.map((group) => (
                <section
                  key={group.area}
                  id={`blog-locality-${localitySlugId(group.area)}`}
                  className="scroll-mt-28"
                >
                  <div className="mb-4 flex items-end justify-between gap-4 border-b border-luxury-border pb-3">
                    <h2 className="font-display text-xl font-semibold text-luxury-heading md:text-2xl">
                      {group.area}
                    </h2>
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-luxury-muted">
                      {group.posts.length} article{group.posts.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <ul className="grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                    {group.posts.map((post) => {
                      const published = formatBlogDate(post.publishedAt);
                      const cover = projectImages[post.projectSlug];
                      return (
                        <li key={post.slug}>
                          <Link
                            to={`/blog/${post.slug}`}
                            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-luxury-border bg-white shadow-luxury-soft transition hover:-translate-y-0.5 hover:border-luxury-primary/30"
                          >
                            <div className="overflow-hidden">
                              <PostCover post={post} projectImage={cover} />
                            </div>
                            <div className="flex flex-1 flex-col gap-1.5 p-3.5 md:p-4">
                              {published ? (
                                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-luxury-muted">
                                  {published}
                                </span>
                              ) : null}
                              <span className="font-display text-base font-semibold leading-snug text-luxury-heading group-hover:text-luxury-primary">
                                {post.title}
                              </span>
                              {post.excerpt ? (
                                <span className="line-clamp-2 text-xs leading-relaxed text-luxury-body">
                                  {post.excerpt}
                                </span>
                              ) : null}
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
