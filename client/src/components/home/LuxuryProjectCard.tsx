import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import type { Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectUrl } from "@/lib/projectUrl";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import { cn } from "@/lib/utils";

export interface LuxuryProjectCardProps {
  project: Project;
  isShortlisted: boolean;
  onShortlist: (id: string) => void;
  /** Kept for callers; compare UI is hidden on public surfaces. */
  isInCompare?: boolean;
  onToggleCompare?: (project: Project) => void;
}

export default function LuxuryProjectCard({
  project,
  isShortlisted,
  onShortlist,
}: LuxuryProjectCardProps) {
  const id = String(project.id || project._id || "");
  const name = getProjectPublicName(project);
  const developer = project.developer || project.builder || "";
  const configLabel =
    project.unitConfigs?.slice(0, 2).map((u) => u.type).filter(Boolean).join(" · ") ||
    project.sizes ||
    "";
  const href = getProjectUrl(project);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-luxury-border bg-white transition hover:border-luxury-primary/30">
      <div className="relative shrink-0">
        <Link to={href} className="block" tabIndex={-1} aria-hidden>
          <div className="aspect-[16/10] overflow-hidden bg-luxury-bg">
            <img
              src={processImageSrc(project.image)}
              alt={project.imageAlt || name}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              loading="lazy"
            />
          </div>
        </Link>

        {project.status ? (
          <span className="absolute left-2.5 top-2.5 rounded bg-white/95 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-luxury-heading">
            {project.status}
          </span>
        ) : null}

        <button
          type="button"
          aria-label={isShortlisted ? "Remove from saved" : "Save property"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (id) onShortlist(id);
          }}
          className={cn(
            "absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full transition",
            isShortlisted
              ? "bg-luxury-primary text-white"
              : "bg-black/40 text-white hover:bg-white hover:text-luxury-primary",
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", isShortlisted && "fill-current")} strokeWidth={2} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        {developer ? (
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-muted">
            {developer}
          </p>
        ) : null}

        <Link to={href}>
          <h3 className="line-clamp-1 font-display text-base font-semibold leading-snug text-luxury-heading group-hover:text-luxury-primary">
            {name}
          </h3>
        </Link>

        <p className="text-sm font-semibold text-luxury-primary">
          {project.priceRange || "Price on request"}
        </p>

        <p className="line-clamp-1 text-xs text-luxury-muted">
          {[configLabel, project.possession].filter(Boolean).join(" · ") || "—"}
        </p>

        <div className="mt-auto flex gap-2 pt-2.5">
          <Link
            to={href}
            className="flex-1 rounded-lg bg-luxury-primary py-2 text-center text-xs font-semibold text-white hover:bg-luxury-primary-hover"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
