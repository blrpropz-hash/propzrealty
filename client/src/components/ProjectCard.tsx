import { Heart, MapPin, Building2, ArrowRight } from "lucide-react";
import type { Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";

interface ProjectCardProps {
  project: Project;
  onView: (project: Project) => void;
  onShortlist: (project: Project) => void;
  isShortlisted?: boolean;
}

const STATUS_STYLES: Record<string, { dot: string; text: string; bg: string }> = {
  "Ready to Move": { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200/70" },
  "Under Construction": { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200/70" },
  "New Launch": { dot: "bg-blue-500", text: "text-blue-700", bg: "bg-blue-50 border-blue-200/70" },
  "Upcoming": { dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50 border-slate-200/70" },
};

export default function ProjectCard({ project, onView, onShortlist, isShortlisted }: ProjectCardProps) {
  const status = STATUS_STYLES[project.status] ?? STATUS_STYLES["Upcoming"];

  return (
    <article
      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-border/50 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card-hover"
      onClick={() => onView(project)}
    >
      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={processImageSrc(project.image)}
          alt={project.imageAlt || project.name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />

        {/* Type */}
        <span className="absolute right-3 top-3 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold capitalize text-white backdrop-blur-sm">
          {project.type}
        </span>

        {/* Shortlist */}
        <button
          onClick={(e) => { e.stopPropagation(); onShortlist(project); }}
          className={`absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all active:scale-90 ${
            isShortlisted
              ? "border-primary bg-primary text-white"
              : "border-white/40 bg-black/30 text-white backdrop-blur-sm hover:border-white hover:bg-white hover:text-primary"
          }`}
          aria-label={isShortlisted ? "Remove from shortlist" : "Add to shortlist"}
        >
          <Heart className={`h-4 w-4 ${isShortlisted ? "fill-current" : ""}`} strokeWidth={2} />
        </button>
      </div>

      {/* Body */}
      <div className="p-5">
        {/* Status + developer */}
        <div className="flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.bg} ${status.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
            {project.status}
          </span>
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{project.developer}</p>
        </div>

        {/* Name */}
        <h3 className="mt-3 line-clamp-1 font-display text-lg font-bold leading-tight text-foreground">
          {project.name}
        </h3>

        {/* Location + Size */}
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

        {/* Divider */}
        <div className="my-4 border-t border-border/40" />

        {/* Price */}
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Starting from</p>
            <p className="mt-0.5 font-display text-xl font-bold text-primary">{project.priceRange}</p>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-muted-foreground">
            {project.pricePerSqft}
          </span>
        </div>

        {/* CTA */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            const evt = new CustomEvent("book-visit", { detail: { project, id: project.id || project._id } });
            window.dispatchEvent(evt);
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 py-2.5 text-sm font-semibold text-primary transition-all hover:bg-primary hover:text-white hover:border-primary"
        >
          Book Site Visit
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </article>
  );
}
