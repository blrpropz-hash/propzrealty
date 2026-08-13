import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Building2, MapPin } from "lucide-react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import FeaturedListingCard from "@/components/FeaturedListingCard";
import { getProjects } from "@/services/projectService";
import type { Project } from "@/services/projectService";
import { findDeveloperBySlug, getProjectsForSlug, isLodhaDeveloper } from "@/lib/developerDirectory";
import { useShortlist } from "@/contexts/ShortlistContext";
import { useCompare } from "@/contexts/CompareContext";
import { applySeo } from "@/lib/seo";

export default function DeveloperProfile() {
  const { slug } = useParams<{ slug: string }>();
  const { toggleShortlist, isShortlisted } = useShortlist();
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);

  const dev = useMemo(
    () => (slug ? findDeveloperBySlug(slug, projects) : null),
    [slug, projects]
  );

  const listed = useMemo(
    () => (slug ? getProjectsForSlug(slug, projects) : []),
    [slug, projects]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const all = await getProjects();
        if (!cancelled) setProjects(all);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!dev) return;
    applySeo({
      title: `${dev.name} | Builders | Propz Realty`,
      description: `Explore ${dev.projectCount} project${dev.projectCount === 1 ? "" : "s"} by ${dev.name} on Propz Realty.`,
      canonicalUrl: `https://propzrealty.in/developers/${dev.slug}`,
    });
  }, [dev]);

  if (!loading && slug && !dev) {
    return (
      <div className="min-h-screen bg-mesh font-body">
        <main className="container mx-auto px-4 pb-28 pt-28 text-center md:pb-12">
          <div className="glass-panel mx-auto max-w-md rounded-2xl p-10">
            <h1 className="font-display text-2xl font-semibold">Builder not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              This profile may have been removed or the link is incorrect.
            </p>
            <Button asChild className="mt-6 rounded-xl">
              <Link to="/developers">Back to directory</Link>
            </Button>
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  const cover = dev?.coverImage;
  const partnerLogo = Boolean(dev && isLodhaDeveloper(dev.name));

  return (
    <div className="min-h-screen bg-mesh font-body">
      <main className="container mx-auto px-4 pb-28 pt-24 md:pb-12 md:pt-28">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 mb-6 gap-2 rounded-xl text-muted-foreground hover:text-foreground"
          asChild
        >
          <Link to="/developers">
            <ArrowLeft className="h-4 w-4" />
            All builders
          </Link>
        </Button>

        {loading || !dev ? (
          <div className="glass-panel h-48 animate-pulse rounded-2xl border-border/40 bg-muted/30" />
        ) : (
          <>
            <div className="glass-panel overflow-hidden rounded-3xl">
              <div className={`relative h-44 md:h-56 ${partnerLogo ? "bg-white" : ""}`}>
                {cover ? (
                  <img
                    src={cover}
                    alt=""
                    className={
                      partnerLogo
                        ? "h-full w-full object-contain object-center p-6 md:p-8"
                        : "h-full w-full object-cover object-center"
                    }
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/20 to-muted/30">
                    <Building2 className="h-16 w-16 text-primary/35" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
                    {dev.name}
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
                      {dev.projectCount} active {dev.projectCount === 1 ? "listing" : "listings"}
                    </span>
                    {dev.areas.length > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-primary/80" />
                        {dev.areas.join(" · ")}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <section className="mt-10">
              <h2 className="font-display text-xl font-semibold tracking-tight md:text-2xl">
                Projects
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                View details, shortlist, or add projects to compare — same as the home page.
              </p>

              {listed.length === 0 ? (
                <div className="glass-panel mt-6 rounded-2xl p-8 text-center text-muted-foreground">
                  No projects are linked to this builder yet.
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {listed.map((p, i) => (
                    <FeaturedListingCard
                      key={p.id}
                      project={p}
                      listIndex={i}
                      isShortlisted={isShortlisted(p.id)}
                      onShortlist={(id) => void toggleShortlist(id)}
                      isInCompare={isInCompare(p.id)}
                      onToggleCompare={(proj) =>
                        isInCompare(proj.id) ? removeFromCompare(proj.id) : addToCompare(proj)
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <SiteFooter />
      <BottomNav />
    </div>
  );
}
