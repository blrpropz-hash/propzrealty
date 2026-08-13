import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { applySeo } from "@/lib/seo";
import { useNonEmptySeoListingGroups } from "@/hooks/useNonEmptySeoListingGroups";

/**
 * HTML sitemap — categories by locality (only categories with matching projects).
 */
export default function SitemapPage() {
  const { groups, loading } = useNonEmptySeoListingGroups();

  useEffect(() => {
    applySeo({
      title: "Sitemap | Browse Homes by Locality | Propz Realty",
      description:
        "Explore Propz Realty sitemap — apartments, villas, and BHK categories across Bengaluru localities including Whitefield, Sarjapur Road, North Bangalore, and more.",
      canonicalUrl: "https://propzrealty.in/sitemap",
    });
  }, []);

  return (
    <div className="min-h-screen bg-luxury-bg text-luxury-body">
      <main className="container py-10 md:py-14">
        <header className="mb-10 max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-luxury-accent">Sitemap</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-luxury-heading md:text-4xl">
            Browse homes by locality
          </h1>
          <p className="mt-3 text-base leading-relaxed text-luxury-body md:text-lg">
            Find apartments, villas, and configuration pages across Bengaluru. Only categories with live inventory are listed.
          </p>
        </header>

        {loading ? (
          <div className="flex min-h-[24vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-luxury-primary border-t-transparent" />
          </div>
        ) : groups.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-luxury-border bg-white/70 px-6 py-12 text-center text-sm text-luxury-muted">
            No category pages with matching projects right now.{" "}
            <Link to="/projects" className="font-semibold text-luxury-primary hover:underline">
              Browse all projects
            </Link>
            .
          </p>
        ) : (
          <>
            <nav
              aria-label="Jump to locality"
              className="mb-12 rounded-[22px] border border-luxury-border bg-white p-5 shadow-luxury-soft md:p-6"
            >
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-luxury-primary">
                Jump to locality
              </p>
              <ul className="flex flex-wrap gap-2">
                {groups.map((group) => (
                  <li key={group.area}>
                    <a
                      href={`#locality-${slugId(group.area)}`}
                      className="inline-flex rounded-full border border-luxury-border bg-luxury-bg px-3.5 py-1.5 text-sm font-medium text-luxury-heading transition-colors hover:border-luxury-primary/40 hover:text-luxury-primary"
                    >
                      {group.area}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="space-y-12 md:space-y-14">
              {groups.map((group) => (
                <section key={group.area} id={`locality-${slugId(group.area)}`} className="scroll-mt-28">
                  <div className="mb-5 flex items-end justify-between gap-4 border-b border-luxury-border pb-3">
                    <h2 className="font-display text-2xl font-semibold text-luxury-heading">{group.area}</h2>
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-luxury-muted">
                      {group.links.length} pages
                    </span>
                  </div>
                  <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {group.links.map((link) => (
                      <li key={link.slug}>
                        <Link
                          to={`/${link.slug}`}
                          className="text-sm leading-snug text-luxury-body transition-colors hover:text-luxury-primary hover:underline"
                        >
                          {link.h1}
                        </Link>
                      </li>
                    ))}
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

function slugId(area: string) {
  return area
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
