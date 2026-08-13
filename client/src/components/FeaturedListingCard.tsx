import { Link } from "react-router-dom";
import { MapPin, Building2, Heart, GitCompareArrows, ArrowRight } from "lucide-react";
import type { Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectUrl } from "@/lib/projectUrl";
import { getProjectPublicName } from "@/lib/projectDetailSections";

const STATUS_STYLES: Record<string, { dot: string; text: string; bg: string }> = {
  "Ready to Move": { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200/70" },
  "Under Construction": { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200/70" },
  "New Launch": { dot: "bg-blue-500", text: "text-blue-700", bg: "bg-blue-50 border-blue-200/70" },
  "Upcoming": { dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50 border-slate-200/70" },
};

export interface FeaturedListingCardProps {
  project: Project;
  /** Used for staggered `animate-fade-in` delay (home / listing grids). */
  listIndex?: number;
  isShortlisted: boolean;
  onShortlist: (projectId: string) => void;
  isInCompare: boolean;
  onToggleCompare: (project: Project) => void;
}

export default function FeaturedListingCard({
  project,
  listIndex = 0,
  isShortlisted,
  onShortlist,
  isInCompare,
  onToggleCompare,
}: FeaturedListingCardProps) {
  const status = STATUS_STYLES[project.status] ?? STATUS_STYLES["Upcoming"];
  const projectId = String(project.id || project._id || "");
  const cardName = getProjectPublicName(project);

  return (
    <article
      className="group animate-fade-in overflow-hidden rounded-2xl border border-border/50 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card-hover"
      style={{ animationDelay: `${listIndex * 0.06}s` }}
    >
      <Link to={getProjectUrl(project)} className="block">
        <div className="relative aspect-[16/10] overflow-hidden">
          <img
            src={processImageSrc(project.image)}
            alt={project.imageAlt || cardName}
            className="h-full w-full object-cover object-center"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
          <span className="absolute right-3 top-3 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold capitalize text-white backdrop-blur-sm">
            {project.type}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (projectId) onShortlist(projectId);
            }}
            className={`absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all active:scale-90 ${
              isShortlisted
                ? "border-primary bg-primary text-white"
                : "border-white/40 bg-black/30 text-white backdrop-blur-sm hover:bg-white hover:text-primary hover:border-white"
            }`}
          >
            <Heart className={`h-4 w-4 ${isShortlisted ? "fill-current" : ""}`} strokeWidth={2} />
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
          <h3 className="mt-3 line-clamp-1 font-display text-lg font-bold leading-tight text-foreground">{cardName}</h3>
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
              <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                Configuration
              </p>
              <p className="mt-0.5 font-display text-xl font-bold text-primary">
                {project.sizes || project.type || "View details"}
              </p>
            </div>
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
          type="button"
          onClick={() => onToggleCompare(project)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-all ${
            isInCompare
              ? "bg-primary text-white"
              : "border border-border/60 text-foreground hover:border-primary/40 hover:text-primary"
          }`}
        >
          <GitCompareArrows className="h-4 w-4" />
          {isInCompare ? "Added" : "Compare"}
        </button>
      </div>
    </article>
  );
}
