import { Link } from "react-router-dom";
import { BadgeCheck, MessageCircle, MapPin } from "lucide-react";
import type { Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectUrl } from "@/lib/projectUrl";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import { getProjectEffectiveLocation } from "@/lib/mapLocation";
import { cn } from "@/lib/utils";

export type ProjectsListingCardProps = {
  project: Project;
  onTalkToAdvisor: (project: Project) => void;
  onHover?: (projectId: string) => void;
  className?: string;
};

export default function ProjectsListingCard({
  project,
  onTalkToAdvisor,
  onHover,
  className,
}: ProjectsListingCardProps) {
  const id = String(project.id || project._id || "");
  const name = getProjectPublicName(project);
  const developer = project.developer || project.builder || "";
  const location = getProjectEffectiveLocation(project) || project.area || "";
  const configLabel =
    project.unitConfigs?.slice(0, 3).map((u) => u.type).filter(Boolean).join(" · ") ||
    project.sizes ||
    "";
  const amenities = (project.amenities || []).filter(Boolean).slice(0, 4);
  const href = getProjectUrl(project);
  const logoSrc = project.favicon ? processImageSrc(project.favicon) : "";
  const isVerified = Boolean(String(project.rera || "").trim());

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-luxury-border bg-white shadow-[0_8px_30px_-18px_rgba(43,33,29,0.35)] transition duration-300 hover:-translate-y-1 hover:border-luxury-primary/25 hover:shadow-[0_18px_40px_-20px_rgba(110,9,1,0.35)]",
        className,
      )}
      onMouseEnter={() => id && onHover?.(id)}
    >
      <div className="relative shrink-0">
        <Link to={href} className="block" tabIndex={-1} aria-hidden>
          <div className="aspect-[16/10] overflow-hidden bg-luxury-bg">
            <img
              src={processImageSrc(project.image)}
              alt={project.imageAlt || name}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
              loading="lazy"
              decoding="async"
            />
          </div>
        </Link>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          {project.status ? (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-luxury-heading shadow-sm">
              {project.status}
            </span>
          ) : (
            <span />
          )}
          {isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-luxury-primary px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm">
              <BadgeCheck className="h-3 w-3" />
              Verified
            </span>
          ) : null}
        </div>

        {logoSrc ? (
          <div className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-white/70 bg-white/95 p-1.5 shadow-md">
            <img src={logoSrc} alt="" className="max-h-full max-w-full object-contain" loading="lazy" />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        {developer ? (
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-luxury-muted">
            {developer}
          </p>
        ) : null}

        <Link to={href}>
          <h3 className="line-clamp-2 font-display text-lg font-semibold leading-snug text-luxury-heading transition group-hover:text-luxury-primary sm:text-xl">
            {name}
          </h3>
        </Link>

        {location ? (
          <p className="flex items-start gap-1.5 text-sm text-luxury-body">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-luxury-primary/70" />
            <span className="line-clamp-1">{location}</span>
          </p>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-2 border-t border-luxury-border/70 pt-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-muted">Starting</p>
            <p className="font-display text-base font-semibold text-luxury-primary sm:text-lg">
              {project.priceRange || "Price on request"}
            </p>
          </div>
          <div className="text-right">
            {configLabel ? (
              <p className="text-xs font-semibold text-luxury-heading">{configLabel}</p>
            ) : null}
            {project.possession ? (
              <p className="mt-0.5 text-[11px] text-luxury-muted">Possession · {project.possession}</p>
            ) : null}
          </div>
        </div>

        {amenities.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {amenities.map((amenity) => (
              <span
                key={amenity}
                className="rounded-full border border-luxury-border bg-luxury-bg/80 px-2 py-0.5 text-[10px] font-medium text-luxury-body"
              >
                {amenity}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-auto flex gap-2 pt-1">
          <Link
            to={href}
            className="flex flex-1 items-center justify-center rounded-xl bg-luxury-primary px-3 py-2.5 text-center text-xs font-semibold text-white transition hover:bg-luxury-primary-hover sm:text-sm"
          >
            View Details
          </Link>
          <button
            type="button"
            onClick={() => onTalkToAdvisor(project)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-luxury-border bg-white px-3 py-2.5 text-xs font-semibold text-luxury-heading transition hover:border-luxury-primary/40 hover:text-luxury-primary sm:text-sm"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Talk to Advisor
          </button>
        </div>
      </div>
    </article>
  );
}
