import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getProjects, Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import Navbar from "@/components/Navbar";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MapPin, Building2, Heart, GitCompareArrows, Trash2, ArrowRight } from "lucide-react";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectUrl } from "@/lib/projectUrl";

export default function Shortlist() {
  const [projects, setProjects] = useState<Project[]>([]);
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const { shortlistIds, shortlistLoading, removeShortlist } = useShortlist();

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

  const shortlistedProjects = projects.filter((p) => shortlistIds.includes(p.id || ""));

  const handleRemoveShortlist = (id: string) => {
    void removeShortlist(id);
  };

  if (shortlistLoading) {
    return (
      <AppPageShell>
        <Navbar />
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
      <Navbar />
      <main className="container py-8 pb-28 md:py-12 md:pb-12">
        {/* Page header */}
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="rounded-2xl border border-border/50 bg-card px-6 py-5 md:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Your list</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground md:text-4xl">Shortlisted Projects</h1>
            <p className="mt-1 text-muted-foreground">
              {shortlistedProjects.length} {shortlistedProjects.length === 1 ? "project" : "projects"} saved
            </p>
          </div>
          {shortlistedProjects.length > 0 && (
            <Link
              to="/projects"
              className="hidden items-center gap-1.5 rounded-full bg-primary/8 px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/15 md:inline-flex"
            >
              Browse More Projects <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {shortlistedProjects.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {shortlistedProjects.map((project) => {
              const STATUS_STYLES: Record<string, { dot: string; text: string; bg: string }> = {
                "Ready to Move": { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200/70" },
                "Under Construction": { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200/70" },
                "New Launch": { dot: "bg-blue-500", text: "text-blue-700", bg: "bg-blue-50 border-blue-200/70" },
                "Upcoming": { dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50 border-slate-200/70" },
              };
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
                  <div className="flex gap-2 px-5 pb-5">
                    <button
                      onClick={() => handleRemoveShortlist(project.id || "")}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive hover:text-white"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                    <button
                      onClick={() => isInCompare(project.id || "") ? removeFromCompare(project.id || "") : addToCompare(project)}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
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

      <SiteFooter className="mt-auto" />
    </AppPageShell>
  );
}

