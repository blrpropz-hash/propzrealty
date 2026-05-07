import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { getProjects, Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MapPin, Building2, Heart, GitCompareArrows, Trash2, ArrowRight, CalendarDays, Layers3, Building, CheckCircle2 } from "lucide-react";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectUrl } from "@/lib/projectUrl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getProjectEffectiveArea } from "@/lib/mapLocation";
import BookVisitModal from "@/components/BookVisitModal";
import { applySeo } from "@/lib/seo";

const STATUS_STYLES: Record<string, { dot: string; text: string; bg: string }> = {
  "Ready to Move": { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200/70" },
  "Under Construction": { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200/70" },
  "New Launch": { dot: "bg-blue-500", text: "text-blue-700", bg: "bg-blue-50 border-blue-200/70" },
  "Upcoming": { dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50 border-slate-200/70" },
};

const toLocationKey = (project: Project) => {
  const area = String(getProjectEffectiveArea(project) || "").trim();
  if (area) return area;
  const raw = String(project.location || "").trim();
  if (!raw) return "Other";
  return raw.split(",")[0].trim() || "Other";
};

export default function Shortlist() {
  const [projects, setProjects] = useState<Project[]>([]);
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const { shortlistIds, shortlistLoading, removeShortlist } = useShortlist();
  const [activeLocation, setActiveLocation] = useState("");
  const [showBookVisit, setShowBookVisit] = useState(false);
  const [bookingLocation, setBookingLocation] = useState("");
  const [bookingProjects, setBookingProjects] = useState<Project[]>([]);

  useEffect(() => {
    applySeo({
      title: "Shortlist | Propz Realty",
      description: "Review and manage your shortlisted properties before taking the next step.",
      canonicalUrl: "https://propzrealty.in/shortlist",
    });

    let robots = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = "noindex, nofollow";
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getProjects();
        if (data && data.length > 0) {
          setProjects(data);
        } else {
          setProjects(staticProjects as Project[]);
        }
      } catch (error) {
        console.error("Error fetching projects:", error);
        setProjects(staticProjects as Project[]);
      }
    };
    fetchData();
  }, []);

  const shortlistedProjects = useMemo(
    () => projects.filter((p) => shortlistIds.includes(p.id || "")),
    [projects, shortlistIds]
  );

  const projectsByLocation = useMemo(() => {
    const groups = new Map<string, Project[]>();
    shortlistedProjects.forEach((project) => {
      const key = toLocationKey(project);
      const current = groups.get(key) || [];
      groups.set(key, [...current, project]);
    });
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [shortlistedProjects]);

  const hasMultipleLocations = projectsByLocation.length > 1;
  const activeAreaEntry = useMemo(() => {
    if (!projectsByLocation.length) return null;
    if (!hasMultipleLocations) return projectsByLocation[0];
    return projectsByLocation.find(([location]) => location === activeLocation) || projectsByLocation[0];
  }, [projectsByLocation, hasMultipleLocations, activeLocation]);

  const handleRemoveShortlist = (id: string) => {
    void removeShortlist(id);
  };

  const openAreaBooking = (location: string, locationProjects: Project[]) => {
    if (!locationProjects.length) return;
    setBookingLocation(location);
    setBookingProjects(locationProjects);
    setShowBookVisit(true);
  };

  useEffect(() => {
    if (!projectsByLocation.length) {
      setActiveLocation("");
      return;
    }
    if (!activeLocation || !projectsByLocation.some(([location]) => location === activeLocation)) {
      setActiveLocation(projectsByLocation[0][0]);
    }
  }, [projectsByLocation, activeLocation]);

  const renderProjectCards = (locationProjects: Project[]) => (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {locationProjects.map((project) => {
        const status = STATUS_STYLES[project.status] ?? STATUS_STYLES["Upcoming"];
        return (
          <article
            key={project.id}
            className="group overflow-hidden rounded-2xl border border-border/50 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card-hover"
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
            <div className="grid grid-cols-2 gap-2 px-5 pb-5">
              <button
                onClick={() => handleRemoveShortlist(project.id || "")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive hover:text-white"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </button>
              <button
                onClick={() => isInCompare(project.id || "") ? removeFromCompare(project.id || "") : addToCompare(project)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                  isInCompare(project.id || "")
                    ? "bg-primary text-white"
                    : "border border-border/60 text-foreground hover:border-primary/40 hover:text-primary"
                }`}
              >
                <GitCompareArrows className="h-4 w-4" />
                {isInCompare(project.id || "") ? "Added" : "Compare"}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );

  const renderAreaHeader = (location: string, locationProjects: Project[]) => (
    <div className="overflow-hidden rounded-2xl border border-primary/20 bg-[linear-gradient(145deg,hsl(var(--primary)/0.08),transparent_46%),hsl(var(--card))] p-4 shadow-card sm:p-5">
      <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-foreground">
            <Layers3 className="h-3.5 w-3.5 text-primary" />
            Visit Plan
          </span>
          <span className="rounded-full border border-border/60 bg-background px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {locationProjects.length} {locationProjects.length === 1 ? "Project" : "Projects"}
          </span>
        </div>

        <h2 className="font-display text-2xl font-semibold leading-tight text-foreground md:text-3xl">{location}</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-foreground/80 md:text-base">
          Book one slot and cover shortlisted projects in this area in the same visit plan.
        </p>

        <div className="rounded-xl border border-border/60 bg-background/90 p-3.5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
            Included Projects
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {locationProjects.slice(0, 6).map((project) => (
              <div
                key={`${location}-${project.id || project._id || project.name}`}
                className="inline-flex min-h-10 min-w-0 items-start gap-2 rounded-lg border border-border/70 bg-muted/20 px-2.5 py-2 text-sm font-medium text-foreground"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/90" />
                <span className="line-clamp-1 break-words leading-snug sm:line-clamp-2 lg:line-clamp-none">{project.name}</span>
              </div>
            ))}
          </div>
          {locationProjects.length > 6 ? (
            <p className="mt-2 text-xs text-muted-foreground">+{locationProjects.length - 6} more projects</p>
          ) : null}
        </div>

        <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-3 sm:p-3.5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Area Summary</p>
            <p className="mt-1 text-sm font-semibold text-foreground sm:text-base">{location}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {locationProjects.length} shortlisted {locationProjects.length === 1 ? "project" : "projects"}
            </p>
          </div>

          <button
            type="button"
            disabled={locationProjects.length === 0}
            onClick={() => openAreaBooking(location, locationProjects)}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CalendarDays className="h-4 w-4" />
            Book Site Visit
          </button>

          <div className="mt-2 border-t border-border/60 pt-2">
            <p className="text-xs text-muted-foreground">
              Same booking form and confirmation flow as project detail.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  if (shortlistLoading) {
    return (
      <AppPageShell>
        <div className="container py-24 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="mt-4 text-muted-foreground">Loading…</p>
        </div>
        <SiteFooter />
      </AppPageShell>
    );
  }

  return (
    <AppPageShell>
      <main className="container overflow-x-hidden py-8 pb-28 md:py-12 md:pb-12">
        {/* Page header */}
        <div className="mb-10 overflow-hidden rounded-3xl border border-border/50 bg-[linear-gradient(140deg,hsl(var(--primary)/0.14),transparent_45%),linear-gradient(0deg,hsl(var(--card)),hsl(var(--card)))] p-6 shadow-card md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary">Your shortlist</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                Plan Visits Smarter
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-base">
                Grouped by area so you can schedule one slot per micro-market and cover all shortlisted projects in a single run.
              </p>
              <p className="mt-2 text-sm font-medium text-foreground">
                {shortlistedProjects.length} {shortlistedProjects.length === 1 ? "project" : "projects"} saved
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                Continue Browsing <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
        {shortlistedProjects.length > 0 ? (
          <div className="space-y-6">
            {hasMultipleLocations ? (
              <Tabs value={activeLocation} onValueChange={setActiveLocation}>
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)] lg:items-start">
                  <div className="order-2 lg:order-1">
                    {projectsByLocation.map(([location, locationProjects]) => (
                      <TabsContent key={location} value={location} className="mt-0">
                        {renderProjectCards(locationProjects)}
                      </TabsContent>
                    ))}
                  </div>
                  <div className="order-1 min-w-0 space-y-4 lg:order-2">
                    <div>
                      <TabsList className="h-auto w-full flex-wrap justify-start gap-1.5 rounded-2xl border border-border/50 bg-card p-1.5">
                        {projectsByLocation.map(([location, locationProjects]) => (
                          <TabsTrigger
                            key={location}
                            value={location}
                            className="max-w-full rounded-xl border border-transparent px-3 py-2 text-xs font-semibold whitespace-normal data-[state=active]:border-primary/20 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:text-sm"
                          >
                            {location}
                            <span className="ml-1.5 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-bold text-foreground data-[state=active]:bg-primary-foreground/15 data-[state=active]:text-primary-foreground">
                              {locationProjects.length}
                            </span>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-border/50 bg-card p-4">
                        <p className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                          <Building className="h-4 w-4 text-primary" />
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Saved projects</p>
                        <p className="mt-1 font-display text-2xl font-bold text-foreground">{shortlistedProjects.length}</p>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-card p-4">
                        <p className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                          <MapPin className="h-4 w-4 text-primary" />
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Areas covered</p>
                        <p className="mt-1 font-display text-2xl font-bold text-foreground">{projectsByLocation.length}</p>
                      </div>
                    </div>
                    {activeAreaEntry ? renderAreaHeader(activeAreaEntry[0], activeAreaEntry[1]) : null}
                  </div>
                </div>
              </Tabs>
            ) : (
              projectsByLocation.map(([location, locationProjects]) => (
                <section key={location} className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)] lg:items-start">
                  <div>{renderProjectCards(locationProjects)}</div>
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-border/50 bg-card p-4">
                        <p className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                          <Building className="h-4 w-4 text-primary" />
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Saved projects</p>
                        <p className="mt-1 font-display text-2xl font-bold text-foreground">{shortlistedProjects.length}</p>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-card p-4">
                        <p className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                          <MapPin className="h-4 w-4 text-primary" />
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Areas covered</p>
                        <p className="mt-1 font-display text-2xl font-bold text-foreground">{projectsByLocation.length}</p>
                      </div>
                    </div>
                    {renderAreaHeader(location, locationProjects)}
                  </div>
                </section>
              ))
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-border/50 bg-card py-20 text-center shadow-card">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/8">
              <Heart className="h-10 w-10 text-primary/50" />
            </div>
            <h3 className="mt-5 text-xl font-bold text-foreground">No shortlisted projects yet</h3>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">
              Browse projects and tap the heart icon to save them here for easy comparison.
            </p>
            <Link
              to="/projects"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary/90"
            >
              Browse Projects <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {shortlistedProjects.length > 0 && (
          <div className="mt-8 text-center md:hidden">
            <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              Browse More Projects <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </main>

      {showBookVisit && bookingProjects.length > 0 ? (
        <BookVisitModal
          projectId={bookingProjects[0]?.id || bookingProjects[0]?._id}
          projectName={bookingProjects.map((p) => p.name).join(", ")}
          projectLocation={bookingLocation}
          onClose={() => setShowBookVisit(false)}
        />
      ) : null}

      <SiteFooter className="mt-auto" />
    </AppPageShell>
  );
}

