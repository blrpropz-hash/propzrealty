import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin } from "lucide-react";
import { LuxuryHeading, LuxurySection } from "@/components/home/LuxurySection";
import { BANGALORE_AREAS, type BangaloreArea } from "@/lib/luxuryTheme";
import { cn } from "@/lib/utils";
import { projectMatchesArea, getProjectEffectiveLocation, getNonEmptyBangaloreAreas } from "@/lib/mapLocation";
import { getProjectUrl } from "@/lib/projectUrl";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import type { Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";
import LuxuryAreaProjectsMap from "@/components/home/LuxuryAreaProjectsMap";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";

type Props = {
  projects: Project[];
  section?: HomeSectionConfig;
};

export default function LuxuryAreaMap({ projects, section }: Props) {
  const visibleAreas = useMemo(() => getNonEmptyBangaloreAreas(projects), [projects]);
  const [active, setActive] = useState<BangaloreArea>(BANGALORE_AREAS[0]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const projectListRef = useRef<HTMLElement | null>(null);
  const copy = sectionCopy(section, "heatmap");
  const ctaLabel = (copy.ctaText || "All in {area}").replace(/\{area\}/gi, active.name);
  const ctaHref = copy.ctaLink?.includes("search=")
    ? copy.ctaLink
    : `${copy.ctaLink || "/projects"}?search=${encodeURIComponent(active.name)}`;

  useEffect(() => {
    if (!visibleAreas.length) return;
    if (!visibleAreas.some((area) => area.slug === active.slug)) {
      setActive(visibleAreas[0]);
      setFocusedId(null);
    }
  }, [visibleAreas, active.slug]);

  const areaProjects = useMemo(
    () => projects.filter((p) => projectMatchesArea(p, active)).slice(0, 24),
    [projects, active],
  );

  const focusedProject = useMemo(
    () => (focusedId ? areaProjects.find((p) => String(p.id || p._id || "") === focusedId) : null),
    [areaProjects, focusedId],
  );

  const handleFocusProject = useCallback((id: string) => {
    setFocusedId(id);
  }, []);

  const showProjectsOnSite = useCallback(() => {
    const first = areaProjects[0];
    if (first) setFocusedId(String(first.id || first._id || ""));
    projectListRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [areaProjects]);

  const areaCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const area of visibleAreas) {
      counts.set(area.slug, projects.filter((p) => projectMatchesArea(p, area)).length);
    }
    return counts;
  }, [projects, visibleAreas]);

  if (!visibleAreas.length) return null;

  return (
    <LuxurySection className="!pt-[15px]" backgroundImageUrl={copy.backgroundImageUrl || undefined}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <LuxuryHeading
          eyebrow={copy.eyebrow}
          title={copy.title}
          subtitle={copy.description ? `${copy.subtitle} ${copy.description}`.trim() : copy.subtitle}
          className="mb-0"
        />
        <Link
          to={ctaHref}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-luxury-primary"
        >
          {ctaLabel}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Mobile corridor chips */}
      <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5 lg:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visibleAreas.map((area) => {
          const selected = area.slug === active.slug;
          const count = areaCounts.get(area.slug) || 0;
          return (
            <button
              key={area.slug}
              type="button"
              onClick={() => {
                setActive(area);
                setFocusedId(null);
              }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold",
                selected
                  ? "border-luxury-primary bg-luxury-primary text-white"
                  : "border-luxury-border bg-white text-luxury-heading",
              )}
            >
              {area.name}
              <span className={cn("tabular-nums", selected ? "text-white/70" : "text-luxury-muted")}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden border-y border-luxury-border bg-white md:rounded-2xl md:border">
        <div className="grid lg:grid-cols-[240px_minmax(0,1fr)_220px]">
          {/* Desktop corridors */}
          <aside className="hidden border-r border-luxury-border lg:block">
            <p className="border-b border-luxury-border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-luxury-muted">
              Corridors
            </p>
            <ul className="max-h-[480px] overflow-y-auto">
              {visibleAreas.map((area) => {
                const selected = area.slug === active.slug;
                const count = areaCounts.get(area.slug) || 0;
                return (
                  <li key={area.slug}>
                    <button
                      type="button"
                      onClick={() => {
                        setActive(area);
                        setFocusedId(null);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 border-b border-luxury-border/60 px-3 py-2.5 text-left transition",
                        selected
                          ? "bg-luxury-primary text-white"
                          : "bg-white text-luxury-heading hover:bg-luxury-bg",
                      )}
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-luxury-accent" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold leading-tight">{area.name}</span>
                        <span className={cn("block truncate text-[10px]", selected ? "text-white/70" : "text-luxury-muted")}>
                          {area.tagline}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                          selected ? "bg-white/15 text-white" : "bg-luxury-bg text-luxury-muted",
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Google Map — all project pins for selected corridor */}
          <div className="relative h-[300px] bg-luxury-bg sm:h-[380px] lg:h-[480px]">
            <LuxuryAreaProjectsMap
              key={active.slug}
              projects={areaProjects}
              area={active}
              focusedId={focusedId}
              onFocusProject={handleFocusProject}
            />

            <div className="pointer-events-none absolute left-2.5 top-2.5 z-[2] max-w-[min(92%,280px)] rounded-lg border border-luxury-border/80 bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-muted">
                {focusedProject ? "Highlighted project" : "Now viewing"}
              </p>
              <p className="font-display text-sm font-semibold text-luxury-heading">
                {focusedProject ? getProjectPublicName(focusedProject) : active.name}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-luxury-muted">
                {focusedProject
                  ? getProjectEffectiveLocation(focusedProject)
                  : `${areaProjects.length} project${areaProjects.length === 1 ? "" : "s"} in ${active.name}`}
              </p>
            </div>

            {/* Keep off the Google logo (bottom-left). Capture clicks so they never open external Maps. */}
            <button
              type="button"
              onClick={showProjectsOnSite}
              className="absolute right-2.5 top-2.5 z-[2] rounded-full border border-luxury-border bg-white px-2.5 py-1 text-[10px] font-semibold text-luxury-heading shadow transition hover:border-luxury-primary hover:text-luxury-primary"
            >
              {areaProjects.length} project{areaProjects.length === 1 ? "" : "s"} · view list
            </button>
          </div>

          {/* Project list */}
          <aside
            ref={projectListRef}
            className="border-t border-luxury-border lg:border-l lg:border-t-0"
          >
            <p className="border-b border-luxury-border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-luxury-muted">
              Projects in {active.name}
            </p>
            {areaProjects.length ? (
              <ul className="max-h-[220px] overflow-y-auto lg:max-h-[440px]">
                {areaProjects.map((project) => {
                  const id = String(project.id || project._id || "");
                  const name = getProjectPublicName(project);
                  const selected = focusedId === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => handleFocusProject(id)}
                        className={cn(
                          "flex w-full gap-2.5 border-b border-luxury-border/60 px-2.5 py-2 text-left transition",
                          selected ? "bg-luxury-primary/8 ring-1 ring-inset ring-luxury-primary/25" : "bg-white hover:bg-luxury-bg/70",
                        )}
                      >
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-md bg-luxury-bg">
                          {project.image ? (
                            <img
                              src={processImageSrc(project.image)}
                              alt=""
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : null}
                        </div>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-1 text-xs font-semibold text-luxury-heading">{name}</span>
                          <span className="mt-0.5 line-clamp-1 text-[10px] text-luxury-muted">
                            {project.priceRange || "Price on request"}
                          </span>
                          <Link
                            to={getProjectUrl(project)}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-0.5 inline-flex text-[10px] font-semibold text-luxury-primary"
                          >
                            Details →
                          </Link>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-3 py-6 text-center text-xs text-luxury-muted">
                No listed projects in this corridor yet.
              </p>
            )}
          </aside>
        </div>
      </div>
    </LuxurySection>
  );
}
