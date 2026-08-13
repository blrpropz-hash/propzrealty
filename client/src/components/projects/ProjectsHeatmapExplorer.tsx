import { useEffect, useMemo } from "react";
import { MapPin } from "lucide-react";
import LuxuryAreaProjectsMap from "@/components/home/LuxuryAreaProjectsMap";
import { BANGALORE_AREAS } from "@/lib/luxuryTheme";
import { getNonEmptyBangaloreAreas, projectMatchesArea } from "@/lib/mapLocation";
import { parsePriceRange } from "@/lib/filterProjects";
import type { Project } from "@/services/projectService";
import { cn } from "@/lib/utils";

export type MicroMarket = (typeof BANGALORE_AREAS)[number];

type Props = {
  /** Projects used for area counts — pass category-filtered list on SEO pages. */
  allProjects: Project[];
  /** Projects to pin on the heatmap (already filtered for the active corridor / filters). */
  mapProjects: Project[];
  activeArea: MicroMarket;
  focusedId: string | null;
  onSelectArea: (area: MicroMarket) => void;
  onFocusProject: (id: string) => void;
  /** Area-specific category pages — hide micro-market switcher and lock to activeArea. */
  lockArea?: boolean;
};

function formatAvgStartingPrice(projects: Project[]): string {
  const mins = projects
    .map((p) => parsePriceRange(p.priceRange)[0])
    .filter((n) => Number.isFinite(n) && n > 0 && n < Infinity);
  if (!mins.length) return "—";
  const avg = mins.reduce((sum, n) => sum + n, 0) / mins.length;
  if (avg >= 100) return `₹${(avg / 100).toFixed(avg >= 1000 ? 1 : 2)} Cr`;
  return `₹${Math.round(avg)} L`;
}

function possessionSummary(projects: Project[]): string {
  const counts = new Map<string, number>();
  for (const p of projects) {
    const key = String(p.possession || "").trim();
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  if (!counts.size) return "Timelines vary";
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const [top, topCount] = sorted[0];
  if (sorted.length === 1 || topCount >= projects.length * 0.5) return top;
  return `${top} · +${sorted.length - 1} more`;
}

export default function ProjectsHeatmapExplorer({
  allProjects,
  mapProjects,
  activeArea,
  focusedId,
  onSelectArea,
  onFocusProject,
  lockArea = false,
}: Props) {
  const visibleAreas = useMemo(() => getNonEmptyBangaloreAreas(allProjects), [allProjects]);

  const areaCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const area of visibleAreas) {
      counts.set(area.slug, allProjects.filter((p) => projectMatchesArea(p, area)).length);
    }
    return counts;
  }, [allProjects, visibleAreas]);

  // If the active corridor has no projects, jump to the first non-empty one.
  useEffect(() => {
    if (lockArea || !visibleAreas.length) return;
    if (!visibleAreas.some((area) => area.slug === activeArea.slug)) {
      onSelectArea(visibleAreas[0]);
    }
  }, [lockArea, visibleAreas, activeArea.slug, onSelectArea]);

  const stats = useMemo(
    () => ({
      count: mapProjects.length,
      avgPrice: formatAvgStartingPrice(mapProjects),
      possession: possessionSummary(mapProjects),
    }),
    [mapProjects],
  );

  const areaList = (
    <ul className="divide-y divide-luxury-border/70">
      {visibleAreas.map((area) => {
        const selected = area.slug === activeArea.slug;
        const count = areaCounts.get(area.slug) || 0;
        return (
          <li key={area.slug}>
            <button
              type="button"
              onClick={() => onSelectArea(area)}
              className={cn(
                "flex w-full items-center gap-2.5 px-3.5 py-3 text-left transition",
                selected
                  ? "bg-luxury-primary text-white"
                  : "bg-white text-luxury-heading hover:bg-luxury-bg",
              )}
            >
              <MapPin
                className={cn("h-3.5 w-3.5 shrink-0", selected ? "text-white/90" : "text-luxury-accent")}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold leading-tight">{area.name}</span>
                <span className={cn("block truncate text-[11px]", selected ? "text-white/70" : "text-luxury-muted")}>
                  {area.tagline}
                </span>
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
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
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-luxury-border bg-white shadow-[0_12px_40px_-24px_rgba(43,33,29,0.45)]">
      {/* Mobile corridor chips — hidden when area is locked to the category */}
      {!lockArea ? (
        <div className="flex gap-1.5 overflow-x-auto border-b border-luxury-border px-3 py-2.5 lg:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {visibleAreas.map((area) => {
            const selected = area.slug === activeArea.slug;
            const count = areaCounts.get(area.slug) || 0;
            return (
              <button
                key={area.slug}
                type="button"
                onClick={() => onSelectArea(area)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
                  selected
                    ? "border-luxury-primary bg-luxury-primary text-white"
                    : "border-luxury-border bg-luxury-bg text-luxury-heading",
                )}
              >
                {area.name}
                <span className={cn("tabular-nums", selected ? "text-white/70" : "text-luxury-muted")}>{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className={cn("grid", !lockArea && "lg:grid-cols-[minmax(220px,260px)_minmax(0,1fr)]")}>
        {!lockArea ? (
          <aside className="hidden border-r border-luxury-border lg:block">
            <div className="sticky top-0">
              <p className="border-b border-luxury-border px-3.5 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-luxury-muted">
                Bangalore micro-markets
              </p>
              <div className="max-h-[min(70vh,640px)] overflow-y-auto">{areaList}</div>
            </div>
          </aside>
        ) : null}

        <div className="min-w-0">
          <div className="grid gap-px border-b border-luxury-border bg-luxury-border sm:grid-cols-2 xl:grid-cols-4">
            <div className="bg-luxury-bg/80 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-muted">Current area</p>
              <p className="mt-0.5 font-display text-base font-semibold text-luxury-heading">{activeArea.name}</p>
            </div>
            <div className="bg-luxury-bg/80 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-muted">Projects</p>
              <p className="mt-0.5 font-display text-base font-semibold text-luxury-heading tabular-nums">
                {stats.count}
              </p>
            </div>
            <div className="bg-luxury-bg/80 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-muted">
                Avg starting price
              </p>
              <p className="mt-0.5 font-display text-base font-semibold text-luxury-primary">{stats.avgPrice}</p>
            </div>
            <div className="bg-luxury-bg/80 px-4 py-3 sm:col-span-2 xl:col-span-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-muted">
                Possession summary
              </p>
              <p className="mt-0.5 line-clamp-1 text-sm font-semibold text-luxury-heading">{stats.possession}</p>
            </div>
          </div>

          <div className="relative h-[280px] bg-luxury-bg sm:h-[360px] lg:h-[440px] xl:h-[500px]">
            <LuxuryAreaProjectsMap
              key={activeArea.slug}
              projects={mapProjects}
              area={activeArea}
              focusedId={focusedId}
              onFocusProject={onFocusProject}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
