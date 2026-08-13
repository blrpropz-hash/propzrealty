import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { LuxuryHeading, LuxuryGlassCard, LuxurySection } from "@/components/home/LuxurySection";
import { getPublicBlogPosts, type BlogPost } from "@/services/blogService";
import { runWhenIdle } from "@/lib/deferIdle";

export default function LuxuryArticles() {
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    runWhenIdle(() => {
      getPublicBlogPosts().then((data) => setPosts(data.slice(0, 3))).catch(() => {});
    }, 1500);
  }, []);

  if (!posts.length) return null;

  return (
    <LuxurySection alt>
      <LuxuryHeading eyebrow="Latest Articles" title="Market insights & buyer guides" />
      <div className="grid gap-5 md:grid-cols-3">
        {posts.map((post) => (
          <Link key={post.slug} to={`/blog/${post.slug}`}>
            <LuxuryGlassCard className="group h-full overflow-hidden transition hover:-translate-y-1">
              {post.featuredImage ? (
                <div className="aspect-[16/10] overflow-hidden">
                  <img src={post.featuredImage} alt={post.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
                </div>
              ) : null}
              <div className="p-6">
                <h3 className="font-display text-lg font-semibold text-luxury-heading">{post.title}</h3>
                <p className="mt-2 line-clamp-3 text-sm text-luxury-body">{post.excerpt}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-luxury-primary">
                  Read article <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </LuxuryGlassCard>
          </Link>
        ))}
      </div>
      <div className="mt-8 text-center">
        <Link to="/blog" className="text-sm font-semibold text-luxury-primary hover:underline">
          View all articles
        </Link>
      </div>
    </LuxurySection>
  );
}
