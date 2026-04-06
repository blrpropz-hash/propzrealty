import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import HeroSection from "@/components/HeroSection";
import { getProjects, Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import { MapPin, Building2, Home, LandPlot, Heart, GitCompareArrows, ArrowRight, Bookmark, Search, Star, ShieldCheck, Clock3, BadgeCheck, PhoneCall } from "lucide-react";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectUrl } from "@/lib/projectUrl";
import { applySeo } from "@/lib/seo";
import {
  SAVED_SEARCH_CHANGE_EVENT,
  SavedSearchItem,
  loadSavedSearches,
} from "@/services/savedSearchService";
import { getAuthChangeEventName } from "@/services/authService";

function toSavedSearchLink(search: SavedSearchItem) {
  const query = new URLSearchParams();
  const f = search.filters;

  if (f.type && f.type !== "all") query.set("type", f.type);
  if (f.status && f.status !== "all") query.set("status", f.status);
  if (f.area && f.area !== "all") query.set("area", f.area);
  if (f.bhk && f.bhk !== "all") query.set("bhk", f.bhk);
  if (f.possession && f.possession !== "all") query.set("possession", f.possession);
  if (f.searchQuery) query.set("search", f.searchQuery);
  if (Number.isFinite(f.priceMin) && f.priceMin > 0) query.set("priceMin", String(f.priceMin));
  if (Number.isFinite(f.priceMax) && f.priceMax < 500) query.set("priceMax", String(f.priceMax));
  if (f.developer && f.developer !== "all") query.set("developer", f.developer);
  if (f.amenities && f.amenities.length > 0) query.set("amenities", f.amenities.join(","));
  if (f.hasReraOnly) query.set("rera", "1");
  if (f.sortBy && f.sortBy !== "relevance") query.set("sort", f.sortBy);

  const queryText = query.toString();
  return queryText ? `/projects?${queryText}` : "/projects";
}

export default function Index() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeType, setActiveType] = useState("all");
  const [projects, setProjects] = useState<Project[]>(staticProjects);
  const [loading, setLoading] = useState(true);
  const [savedSearches, setSavedSearches] = useState<SavedSearchItem[]>([]);
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const { isShortlisted, toggleShortlist } = useShortlist();

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const data = await getProjects();
        if (data && data.length > 0) {
          setProjects(data);
        } else {
          setProjects(staticProjects);
        }
      } catch (error) {
        console.error("Error fetching projects:", error);
        setProjects(staticProjects);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  useEffect(() => {
    applySeo({
      title: "Propz Platform | Find New Launch & Ready-to-Move Homes in Bengaluru",
      description: "Explore verified apartments, villas, and plots in Bengaluru with pricing, amenities, and guided site visits.",
      keywords: ["Bengaluru real estate", "apartments in Bangalore", "new launch projects", "site visit booking"],
    });
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await loadSavedSearches();
        setSavedSearches(data);
      } catch (error) {
        console.error("Error loading saved searches on home:", error);
      }
    };

    void load();

    const handleSavedSearchesChanged = () => {
      void load();
    };

    window.addEventListener(SAVED_SEARCH_CHANGE_EVENT, handleSavedSearchesChanged);
    window.addEventListener(getAuthChangeEventName(), handleSavedSearchesChanged);

    return () => {
      window.removeEventListener(SAVED_SEARCH_CHANGE_EVENT, handleSavedSearchesChanged);
      window.removeEventListener(getAuthChangeEventName(), handleSavedSearchesChanged);
    };
  }, []);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const q = searchQuery.toLowerCase();
      const dev = (p.developer || p.builder || "").toLowerCase();
      const matchesSearch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.location || "").toLowerCase().includes(q) ||
        dev.includes(q) ||
        (p.type || "").toLowerCase().includes(q) ||
        (p.status || "").toLowerCase().includes(q);
      const matchesType = activeType === "all" || p.type === activeType;
      return matchesSearch && matchesType;
    });
  }, [projects, searchQuery, activeType]);

  const handleShortlist = (id: string) => {
    void toggleShortlist(id);
  };

  const handleSearch = (query: string) => {
    const typeMap: Record<string, string> = { Apartments: "apartment", Villas: "villa", Plots: "plot" };
    if (typeMap[query]) {
      setActiveType(typeMap[query]);
      setSearchQuery("");
    } else {
      setActiveType("all");
      setSearchQuery(query);
    }
  };

  const typeFilters = [
    { key: "all", label: "All", icon: Home },
    { key: "apartment", label: "Apartments", icon: Building2 },
    { key: "villa", label: "Villas", icon: Home },
    { key: "plot", label: "Plots", icon: LandPlot },
  ];

  const STATUS_STYLES: Record<string, { dot: string; text: string; bg: string }> = {
    "Ready to Move": { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200/70" },
    "Under Construction": { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200/70" },
    "New Launch": { dot: "bg-blue-500", text: "text-blue-700", bg: "bg-blue-50 border-blue-200/70" },
    "Upcoming": { dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50 border-slate-200/70" },
  };

  const readyToMoveCount = projects.filter((p) => p.status === "Ready to Move").length;
  const newLaunchCount = projects.filter((p) => p.status === "New Launch").length;
  const villaCount = projects.filter((p) => p.type === "villa").length;
  const hasActiveFilters = activeType !== "all" || Boolean(searchQuery.trim());

  return (
    <div className="min-h-screen bg-mesh">
      <Navbar />
      <main>
        <HeroSection onSearch={handleSearch} />

        <section className="container py-12 md:py-16">
          {/* Saved searches */}
          {savedSearches.length > 0 && (
            <div className="mb-8 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                <Bookmark className="h-3.5 w-3.5" />
                Saved
              </span>
              {savedSearches.slice(0, 5).map((entry) => (
                <Link
                  key={entry.name}
                  to={toSavedSearchLink(entry)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-all hover:border-primary/40 hover:text-primary"
                >
                  {entry.name}
                </Link>
              ))}
              <Link to="/projects" className="text-xs font-semibold text-primary hover:underline">
                + Manage
              </Link>
            </div>
          )}

          {/* Section header */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-primary" strokeWidth={2} />
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Featured Listings</p>
              </div>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground md:text-3xl">Properties in Bengaluru</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{filteredProjects.length}</span> of {projects.length} homes
              </p>
              {searchQuery && (
                <div className="mt-2 flex items-center gap-2">
                  <p className="text-sm text-muted-foreground">
                    Results for{" "}
                    <span className="font-semibold text-foreground">&quot;{searchQuery}&quot;</span>
                  </p>
                  <button onClick={() => setSearchQuery("")} className="rounded-full bg-muted px-3 py-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    Clear ✕
                  </button>
                </div>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {typeFilters.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setActiveType(key)}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-all ${
                    activeType === key
                      ? "bg-primary text-white shadow-sm"
                      : "border border-border/60 bg-background text-foreground hover:border-primary/40 hover:text-primary"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
              {hasActiveFilters && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setActiveType("all");
                  }}
                  className="rounded-full border border-border/60 bg-background px-4 py-2 text-sm font-semibold text-muted-foreground transition-all hover:border-primary/40 hover:text-primary"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* View all link row */}
          <div className="mb-6 hidden items-center gap-4 md:flex">
            <div className="h-px flex-1 bg-border/40" />
            <div className="flex items-center gap-4">
              <Link
                to="/developers"
                className="text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
              >
                Browse Builders
              </Link>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-4 py-2 text-sm font-semibold text-primary transition-all hover:bg-primary/15"
              >
                View All Projects <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Project grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-2xl border border-border/50 bg-card">
                  <div className="aspect-[16/10] animate-pulse bg-muted" />
                  <div className="space-y-3 p-5">
                    <div className="flex justify-between">
                      <div className="h-5 w-24 animate-pulse rounded-full bg-muted" />
                      <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                    </div>
                    <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
                    <div className="border-t border-border/30 pt-3">
                      <div className="flex justify-between">
                        <div className="h-6 w-28 animate-pulse rounded bg-muted" />
                        <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
                      </div>
                    </div>
                    <div className="h-10 animate-pulse rounded-xl bg-muted/60" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project, i) => {
                const status = STATUS_STYLES[project.status] ?? STATUS_STYLES["Upcoming"];
                return (
                  <article
                    key={project.id}
                    className="group animate-fade-in overflow-hidden rounded-2xl border border-border/50 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card-hover"
                    style={{ animationDelay: `${i * 0.06}s` }}
                  >
                    <Link to={getProjectUrl(project)} className="block">
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <img
                          src={processImageSrc(project.image)}
                          alt={project.imageAlt || project.name}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                        <span className="absolute right-3 top-3 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold capitalize text-white backdrop-blur-sm">{project.type}</span>
                        <button
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleShortlist(project.id); }}
                          className={`absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all active:scale-90 ${
                            isShortlisted(project.id)
                              ? "border-primary bg-primary text-white"
                              : "border-white/40 bg-black/30 text-white backdrop-blur-sm hover:bg-white hover:text-primary hover:border-white"
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${isShortlisted(project.id) ? "fill-current" : ""}`} strokeWidth={2} />
                        </button>
                      </div>
                      <div className="p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.bg} ${status.text}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                            {project.status}
                          </span>
                          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{project.developer}</p>
                        </div>
                        <h3 className="mt-3 line-clamp-1 font-display text-lg font-bold leading-tight text-foreground">{project.name}</h3>
                        <div className="mt-2.5 flex items-center gap-3 text-[13px] text-muted-foreground">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                            <span className="line-clamp-1">{project.location}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-primary/70" />
                            {project.sizes}
                          </span>
                        </div>
                        <div className="my-4 border-t border-border/40" />
                        <div className="flex items-end justify-between">
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Starting from</p>
                            <p className="mt-0.5 font-display text-xl font-bold text-primary">{project.priceRange}</p>
                          </div>
                          <span className="rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-muted-foreground">{project.pricePerSqft}</span>
                        </div>
                      </div>
                    </Link>
                    <div className="grid grid-cols-2 gap-2.5 px-5 pb-5">
                      <Link
                        to={getProjectUrl(project)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-foreground py-2.5 text-sm font-semibold text-background transition-all hover:bg-foreground/90"
                      >
                        View Details <ArrowRight className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => isInCompare(project.id) ? removeFromCompare(project.id) : addToCompare(project)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                          isInCompare(project.id)
                            ? "bg-primary text-white"
                            : "border border-border/60 text-foreground hover:border-primary/40 hover:text-primary"
                        }`}
                      >
                        <GitCompareArrows className="h-4 w-4" />
                        {isInCompare(project.id) ? "Added" : "Compare"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-2xl border border-border/50 bg-card py-24 text-center">
              <Search className="mx-auto h-12 w-12 text-muted-foreground/30" />
              <h3 className="mt-4 text-lg font-semibold text-foreground">No properties found</h3>
              <p className="mt-2 text-sm text-muted-foreground">Try adjusting your search or filters</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setActiveType("all");
                  }}
                  className="rounded-full bg-primary/8 px-6 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/15"
                >
                  Clear all filters
                </button>
                <Link
                  to="/developers"
                  className="rounded-full border border-border/60 bg-background px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  Browse Builders
                </Link>
              </div>
            </div>
          )}

          <div className="mt-8 text-center md:hidden">
            <Link to="/projects" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary/90">
              View All Projects <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="container pb-6 md:pb-10">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="glass-panel p-5">
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12">
                <ShieldCheck className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">Verified Listings</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Explore curated projects with builder details, RERA context, and transparent price bands.
              </p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.15em] text-primary">{projects.length}+ active options</p>
            </div>

            <div className="glass-panel p-5">
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12">
                <Clock3 className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">Faster Decision Cycle</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Save searches, shortlist instantly, and compare projects side-by-side in one flow.
              </p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.15em] text-primary">{readyToMoveCount}+ ready-to-move homes</p>
            </div>

            <div className="glass-panel p-5">
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12">
                <BadgeCheck className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">Guided Site Visits</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Book visit slots directly and get assisted support from discovery to final shortlist.
              </p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.15em] text-primary">{newLaunchCount}+ new launches • {villaCount}+ villas</p>
            </div>
          </div>
        </section>

        <section className="container py-10 md:py-14">
          <div className="glass-panel p-6 md:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">How It Works</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground md:text-3xl">From Search to Site Visit in 3 Steps</h2>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="glass-subtle p-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Step 1</p>
                <h3 className="mt-1 font-semibold text-foreground">Filter Smartly</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">Choose area, budget, BHK, status, and amenities to narrow down fast.</p>
              </div>
              <div className="glass-subtle p-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Step 2</p>
                <h3 className="mt-1 font-semibold text-foreground">Compare and Shortlist</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">Save favorites and compare key details like pricing, possession, and location.</p>
              </div>
              <div className="glass-subtle p-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Step 3</p>
                <h3 className="mt-1 font-semibold text-foreground">Book Your Visit</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">Schedule a site visit and move from browsing to an informed decision.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="container pb-14 md:pb-20">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="glass-panel p-6 md:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Quick Answers</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground md:text-3xl">Frequently Asked Questions</h2>
              <div className="mt-5 space-y-3">
                <details className="glass-subtle px-4 py-3" open>
                  <summary className="cursor-pointer text-sm font-semibold text-foreground">Can I compare multiple properties at once?</summary>
                  <p className="mt-2 text-sm text-muted-foreground">Yes. Add projects to compare and review price, status, configuration, and possession side-by-side.</p>
                </details>
                <details className="glass-subtle px-4 py-3">
                  <summary className="cursor-pointer text-sm font-semibold text-foreground">Do you support ready-to-move and new-launch projects?</summary>
                  <p className="mt-2 text-sm text-muted-foreground">Yes, both. Use filters for status to quickly jump between ready inventory and early-stage launches.</p>
                </details>
                <details className="glass-subtle px-4 py-3">
                  <summary className="cursor-pointer text-sm font-semibold text-foreground">How do I book a site visit?</summary>
                  <p className="mt-2 text-sm text-muted-foreground">Open any project and use the Book Site Visit action. You can schedule a convenient date and time slot.</p>
                </details>
              </div>
            </div>

            <div className="glass-panel p-6 md:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Need Help Choosing?</p>
              <h3 className="mt-2 font-display text-2xl font-bold text-foreground">Talk to a Property Advisor</h3>
              <p className="mt-3 text-sm text-muted-foreground">
                Share your preferred location, budget, and timeline. We will help you build a focused shortlist.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <Link
                  to="/projects"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Explore Projects <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/why-propz"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-white/55 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  Why Propz
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-white/55 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <PhoneCall className="h-4 w-4" /> Sign In for Saved Searches
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
