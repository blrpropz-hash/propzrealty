import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, MapPin, Search } from "lucide-react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import BottomNav from "@/components/BottomNav";
import { Input } from "@/components/ui/input";
import { getProjects } from "@/services/projectService";
import { buildDeveloperSummaries, isLodhaDeveloper, type DeveloperSummary } from "@/lib/developerDirectory";
import { applySeo } from "@/lib/seo";

export default function Developers() {
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [activeArea, setActiveArea] = useState("all");
  const [summaries, setSummaries] = useState<DeveloperSummary[]>([]);

  useEffect(() => {
    applySeo({
      title: "Builders & developers | Propz Realty",
      description: "Browse verified builders and explore their listed projects on Propz Realty.",
      canonicalUrl: "https://propzrealty.in/developers",
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const projects = await getProjects();
        if (!cancelled) setSummaries(buildDeveloperSummaries(projects));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summaries.filter((s) => {
      const matchesArea = activeArea === "all" || s.areas.includes(activeArea);
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.areas.some((a) => a.toLowerCase().includes(q));
      return matchesArea && matchesQuery;
    });
  }, [summaries, query, activeArea]);

  const totalProjects = useMemo(
    () => summaries.reduce((acc, s) => acc + s.projectCount, 0),
    [summaries]
  );

  const topAreas = useMemo(() => {
    const count = new Map<string, number>();
    for (const summary of summaries) {
      for (const area of summary.areas) {
        count.set(area, (count.get(area) ?? 0) + 1);
      }
    }
    return [...count.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([area]) => area);
  }, [summaries]);

  return (
    <div className="min-h-screen bg-mesh font-body">
      <main className="container mx-auto px-4 pb-28 pt-8 md:pb-12 md:pt-10">
        {/* Page header */}
        <div className="mb-10 rounded-2xl border border-border/50 bg-card p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Directory</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                Builders &amp; Developers
              </h1>
              <p className="mt-2 max-w-xl text-muted-foreground md:text-base">
                Explore verified builders and jump straight into their projects across Bengaluru.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                {summaries.length} builders
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground">
                {totalProjects} projects
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground">
                {topAreas.length} key areas
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by builder or area…"
                className="h-12 rounded-xl border-border/60 bg-background pl-10"
              />
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{filtered.length}</span>
              </span>
              {(query || activeArea !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveArea("all");
                  }}
                  className="rounded-full border border-border/60 px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {topAreas.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveArea("all")}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activeArea === "all"
                    ? "border-primary bg-primary text-white"
                    : "border-border/60 bg-background text-foreground hover:border-primary/40 hover:text-primary"
                }`}
              >
                All areas
              </button>
              {topAreas.map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => setActiveArea(area)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    activeArea === area
                      ? "border-primary bg-primary text-white"
                      : "border-border/60 bg-background text-foreground hover:border-primary/40 hover:text-primary"
                  }`}
                >
                  {area}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-48 animate-pulse rounded-2xl border border-border/50 bg-muted/30" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-border/50 bg-card p-10 text-center text-muted-foreground">
            {summaries.length === 0
              ? "No developer data yet. Listings will appear here once projects include builder names."
              : "No builders match your search."}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((d) => (
              <Link
                key={d.slug}
                to={`/developers/${d.slug}`}
                className="group overflow-hidden rounded-2xl border border-border/50 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card-hover"
              >
                <div className={`relative aspect-[16/10] overflow-hidden ${isLodhaDeveloper(d.name) ? "bg-white" : ""}`}>
                  {d.coverImage ? (
                    <img
                      src={d.coverImage}
                      alt=""
                      className={
                        isLodhaDeveloper(d.name)
                          ? "h-full w-full object-contain object-center p-5"
                          : "h-full w-full object-cover object-center"
                      }
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/10 via-primary/5 to-transparent">
                      <Building2 className="h-12 w-12 text-primary/25" />
                    </div>
                  )}
                  {!isLodhaDeveloper(d.name) ? (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  ) : (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent pt-10" />
                  )}
                  <div className="absolute bottom-3 left-4 right-4">
                    <span className="line-clamp-2 text-base font-bold text-white">{d.name}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-3 py-1 text-xs font-semibold text-primary">
                      {d.projectCount} {d.projectCount === 1 ? "project" : "projects"}
                    </span>
                    <span className="text-xs font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100">
                      Profile
                    </span>
                  </div>
                  {d.areas.length > 0 && (
                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/60" />
                      <span className="line-clamp-2">{d.areas.slice(0, 4).join(" · ")}</span>
                    </div>
                  )}
                  <div className="pt-1">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                      View Builder
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
      <BottomNav />
    </div>
  );
}
