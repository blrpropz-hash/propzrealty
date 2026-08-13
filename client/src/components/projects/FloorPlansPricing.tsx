import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Eye, MapPin, Tag, X } from "lucide-react";
import type { Project } from "@/services/projectService";
import type { ProjectMasterPlan } from "@/cms/types";
import { isMasterPlanVisible } from "@/cms/types";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { normalizeBhkPillLabel } from "@/lib/metaBuyerIntelligence";
import type { FloorPlanMetaContext } from "@/lib/metaEvents";
import {
  startFloorPlanDwellTracking,
  stopFloorPlanDwellTracking,
  trackFloorPlanInteraction,
  trackFloorPlanSectionOpen,
} from "@/lib/metaFloorPlanSession";
import {
  formatUnitBhkLabel,
  formatUnitSizeLine,
  resolveUnitAreas,
  type UnitConfigAreas,
} from "@/lib/unitConfigAreas";
import ProjectLandingSectionHead from "@/components/projects/ProjectLandingSectionHead";
import {
  FLOOR_PLAN_PLACEHOLDER_SRC,
  shouldBlurFloorPlanImage,
} from "@/lib/floorPlanPlaceholder";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import {
  getAuthChangeEventName,
  isSiteUserLoggedIn,
} from "@/services/authService";

export type UnitConfigItem = UnitConfigAreas;

/** Cards shown before "Show more" — one desktop row of 4 (includes master plan card if present). */
const INITIAL_VISIBLE = 4;

export type FloorPlansPricingProps = {
  project: Project;
  phoneNumber: string;
  brochureUrl?: string;
  hasVirtualTour?: boolean;
  isTabActive: boolean;
  onBookVisit: (unitType?: string) => void;
  onWhatsApp: (unitType?: string) => void;
  onCall: () => void;
  onView3DTour: () => void;
  /** Opens brochure / lowest-cost flow (login + PDF). */
  onGrabLowestCost?: () => void;
  embedded?: boolean;
  guestLoginMessage?: string;
  sectionTitle?: string;
  sectionLead?: string;
  layout?: "cards" | "pills";
  /** Site master plan — rendered as the first card in the same grid as unit floor plans. */
  masterPlan?: ProjectMasterPlan | null;
};

function bhkTabLabel(type: string, propertyType?: string): string {
  const match = String(type || "").match(/(\d+(?:\.\d+)?)\s*bhk/i);
  if (match) return `${match[1]}BHK`;
  return normalizeBhkPillLabel(type, propertyType).replace(/\s+/g, "");
}

type UnitCardProps = {
  unit: UnitConfigItem;
  project: Project;
  badge?: string;
  onOpen: (unit: UnitConfigItem) => void;
  onVisible?: (unit: UnitConfigItem) => void;
  onGrabLowestCost?: () => void;
  grabLabel: string;
};

function UnitPlanCard({
  unit,
  project,
  badge,
  onOpen,
  onVisible,
  onGrabLowestCost,
  grabLabel,
}: UnitCardProps) {
  const ref = useRef<HTMLElement>(null);
  const seen = useRef(false);
  const unitLabel = formatUnitBhkLabel(unit.type);
  const areaLine =
    formatUnitSizeLine(unit) || resolveUnitAreas(unit).superBuiltUp;
  const location = project.location || project.area || "Bengaluru";
  const publicName = getProjectPublicName(project);
  const planSrc =
    processImageSrc(unit.floorPlanUrl) || FLOOR_PLAN_PLACEHOLDER_SRC;
  const blurPlan = shouldBlurFloorPlanImage(unit.floorPlanUrl);
  const planAlt =
    String(unit.floorPlanAlt || "").trim() ||
    `${unitLabel} floor plan — ${publicName}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || !onVisible) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !seen.current) {
          seen.current = true;
          onVisible(unit);
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onVisible, unit]);

  return (
    <article
      ref={ref}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#e5dbd0] bg-card"
    >
      <button
        type="button"
        onClick={() => onOpen(unit)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#efe6db] text-left"
        aria-label={`View ${unitLabel} floor plan`}
      >
        <img
          src={planSrc}
          alt={planAlt}
          className={cn(
            "h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.02]",
            blurPlan && "scale-110 blur-[14px]",
          )}
          loading="lazy"
          decoding="async"
        />
        {blurPlan ? (
          <>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[70%] bg-gradient-to-t from-[#efe6db]/92 via-[#efe6db]/55 to-transparent backdrop-blur-[2px]"
              aria-hidden
            />
            <span className="absolute inset-x-3 bottom-3 z-[2] rounded-full bg-black/55 px-3 py-1.5 text-center font-body text-[10px] font-semibold uppercase tracking-wider text-white">
              Floor plan on request
            </span>
          </>
        ) : null}
        {badge ? (
          <span className="absolute left-2.5 top-2.5 z-[2] bg-amber-400 px-2.5 py-1 font-body text-[10px] font-extrabold uppercase tracking-wider text-[#2a1d00]">
            {badge}
          </span>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <h3 className="font-display text-[0.98rem] font-semibold leading-snug text-foreground">
          {unitLabel}{" "}
          {unitLabel.toLowerCase().includes("bhk") ? "Home" : ""}
        </h3>
        <div className="mt-0.5 flex items-center gap-1 font-body text-[11px] text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0 text-primary" aria-hidden />
          <span className="line-clamp-1">{location}</span>
        </div>

        <dl className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-2 border-t border-[#ece4dd] pt-2.5">
          <div>
            <dt className="font-body text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
              Config
            </dt>
            <dd className="mt-0.5 font-body text-sm font-bold text-foreground">
              {unitLabel}
            </dd>
          </div>
          <div>
            <dt className="font-body text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
              Area
            </dt>
            <dd className="mt-0.5 font-body text-sm font-bold text-foreground">
              {areaLine && areaLine !== "—" ? areaLine : "On request"}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="font-body text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
              Type
            </dt>
            <dd className="mt-0.5 font-body text-sm font-bold text-foreground">
              {String(project.type || "Apartment")}
            </dd>
          </div>
        </dl>

        {onGrabLowestCost ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onGrabLowestCost();
            }}
            className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 font-body text-xs font-bold text-primary-foreground transition hover:bg-primary/90"
          >
            <Tag className="h-3.5 w-3.5" aria-hidden />
            {grabLabel}
          </button>
        ) : null}
      </div>
    </article>
  );
}

/** Same card chrome as unit floor plans — sits first in the shared grid. Opens in popup. */
function MasterPlanCard({
  masterPlan,
  project,
}: {
  masterPlan: ProjectMasterPlan;
  project: Project;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const images = useMemo(
    () =>
      [...(masterPlan.images || [])]
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
        .map((img) => ({
          ...img,
          src: processImageSrc(img.url) || img.url,
        }))
        .filter((img) => Boolean(img.src)),
    [masterPlan.images],
  );
  const primary = images[0];
  const pdfUrl = String(masterPlan.pdfUrl || "").trim();
  const location = project.location || project.area || "Bengaluru";
  const title = String(masterPlan.title || "Master Plan").trim() || "Master Plan";
  const canOpen = images.length > 0 || Boolean(pdfUrl);
  const active = images[activeIndex] || primary;

  const openPopup = () => {
    if (!canOpen) return;
    setActiveIndex(0);
    setOpen(true);
  };

  return (
    <>
      <article
        id="master-plan"
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#e5dbd0] bg-card"
      >
        {canOpen ? (
          <button
            type="button"
            onClick={openPopup}
            className="relative aspect-[4/3] w-full overflow-hidden bg-[#efe6db] text-left"
            aria-label={`View ${title}`}
          >
            {primary?.src ? (
              <img
                src={primary.src}
                alt={primary.alt || `${title} — ${getProjectPublicName(project)}`}
                className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.02]"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <span className="flex h-full items-center justify-center font-body text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Master plan PDF
              </span>
            )}
            <span className="absolute left-2.5 top-2.5 z-[2] bg-primary px-2.5 py-1 font-body text-[10px] font-extrabold uppercase tracking-wider text-primary-foreground">
              Master Plan
            </span>
          </button>
        ) : null}

        <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
          <h3 className="font-display text-[0.98rem] font-semibold leading-snug text-foreground">
            {title}
          </h3>
          <div className="mt-0.5 flex items-center gap-1 font-body text-[11px] text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0 text-primary" aria-hidden />
            <span className="line-clamp-1">{location}</span>
          </div>

          <dl className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-2 border-t border-[#ece4dd] pt-2.5">
            <div>
              <dt className="font-body text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                Type
              </dt>
              <dd className="mt-0.5 font-body text-sm font-bold text-foreground">Site layout</dd>
            </div>
            <div>
              <dt className="font-body text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                Views
              </dt>
              <dd className="mt-0.5 font-body text-sm font-bold text-foreground">
                {images.length || (pdfUrl ? 1 : 0)}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="font-body text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                Project
              </dt>
              <dd className="mt-0.5 line-clamp-1 font-body text-sm font-bold text-foreground">
                {getProjectPublicName(project)}
              </dd>
            </div>
          </dl>

          {canOpen ? (
            <button
              type="button"
              onClick={openPopup}
              className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 font-body text-xs font-bold text-primary-foreground transition hover:bg-primary/90"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden />
              View master plan
            </button>
          ) : null}
        </div>
      </article>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          hideClose
          flush
          onWheel={() => setOpen(false)}
          className="max-h-[min(92dvh,calc(100dvh-1rem))] max-w-[min(96vw,56rem)] gap-0 overflow-visible border-none bg-transparent p-0 shadow-none sm:rounded-2xl"
        >
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <div className="relative overflow-hidden rounded-2xl bg-[#1a1410] text-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#1a1410]/95 px-4 py-3 backdrop-blur-sm">
              <p className="truncate font-display text-base font-semibold">{title}</p>
              <DialogClose
                type="button"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1a1410] shadow-md transition hover:bg-white/90"
                aria-label="Close master plan"
              >
                <X className="h-5 w-5" strokeWidth={2.5} />
              </DialogClose>
            </div>

            <div className="relative flex max-h-[min(70dvh,640px)] min-h-[240px] items-center justify-center bg-black/40 p-3 sm:p-5">
              {active?.src ? (
                <img
                  src={active.src}
                  alt={active.alt || title}
                  className="max-h-[min(64dvh,600px)] w-full object-contain"
                />
              ) : pdfUrl ? (
                <iframe
                  title={title}
                  src={pdfUrl}
                  className="h-[min(64dvh,600px)] w-full rounded-lg bg-white"
                />
              ) : null}

              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/70"
                    onClick={() =>
                      setActiveIndex((i) => (i - 1 + images.length) % images.length)
                    }
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/70"
                    onClick={() => setActiveIndex((i) => (i + 1) % images.length)}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3">
              <p className="font-body text-xs text-white/70">
                {images.length > 1
                  ? `${activeIndex + 1} / ${images.length}`
                  : getProjectPublicName(project)}
              </p>
              <DialogClose
                type="button"
                className="rounded-full bg-white px-4 py-2.5 font-body text-xs font-bold text-[#1a1410] transition hover:bg-white/90"
              >
                Close
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function FloorPlansPricing({
  project,
  brochureUrl,
  isTabActive,
  onWhatsApp,
  onGrabLowestCost,
  embedded = false,
  sectionTitle = "Pricing & Unit Plans",
  sectionLead = "Review configurations and pick the layout that fits your family.",
  layout = "cards",
  masterPlan = null,
}: FloorPlansPricingProps) {
  const projectId = String(project.id || project._id || "");
  const projectSlug =
    project.slug ||
    project.name?.toLowerCase().replace(/\s+/g, "-") ||
    projectId;

  const units = (project.unitConfigs || []) as UnitConfigItem[];
  const showMasterPlanCard = isMasterPlanVisible(masterPlan);
  const priceSheetUrl = String(
    brochureUrl || project.costSheetUrl || project.brochureUrl || "",
  ).trim();

  const [activePill, setActivePill] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [viewerUnit, setViewerUnit] = useState<UnitConfigItem | null>(null);
  const [loggedIn, setLoggedIn] = useState(() => isSiteUserLoggedIn());

  useEffect(() => {
    const sync = () => setLoggedIn(isSiteUserLoggedIn());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(getAuthChangeEventName(), sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(getAuthChangeEventName(), sync);
    };
  }, []);

  const grabLabel = loggedIn ? "Grab Lowest Details" : "Grab Lowest Cost";
  const viewerSrc = processImageSrc(viewerUnit?.floorPlanUrl);
  const viewerTitle = viewerUnit
    ? `${formatUnitBhkLabel(viewerUnit.type)} floor plan — ${getProjectPublicName(project)}`
    : "Floor plan";

  const pills = useMemo(() => {
    const order: string[] = [];
    const seen = new Set<string>();
    units.forEach((unit) => {
      const label = bhkTabLabel(unit.type, project.type);
      if (!seen.has(label)) {
        seen.add(label);
        order.push(label);
      }
    });
    return order;
  }, [units, project.type]);

  useEffect(() => {
    if (pills.length && !activePill) setActivePill(pills[0]);
  }, [pills, activePill]);

  const visibleUnits = useMemo(() => {
    if (layout === "cards") return units;
    if (!activePill) return units;
    return units.filter(
      (unit) => bhkTabLabel(unit.type, project.type) === activePill,
    );
  }, [units, activePill, project.type, layout]);

  // Master plan shares the same card grid — count it in the initial row and "show more".
  const initialUnitSlots = showMasterPlanCard
    ? Math.max(1, INITIAL_VISIBLE - 1)
    : INITIAL_VISIBLE;
  const totalPlanCards =
    visibleUnits.length + (showMasterPlanCard ? 1 : 0);
  const hiddenCardCount = Math.max(0, totalPlanCards - INITIAL_VISIBLE);

  const displayedUnits = useMemo(() => {
    if (layout !== "cards" || showAll) return visibleUnits;
    return visibleUnits.slice(0, initialUnitSlots);
  }, [layout, showAll, visibleUnits, initialUnitSlots]);

  const hasMore = layout === "cards" && hiddenCardCount > 0;

  const metaBase = useCallback(
    (unit?: UnitConfigItem): FloorPlanMetaContext => ({
      projectId,
      projectSlug,
      projectName: project.name,
      propertyType: project.type,
      locality: project.area || project.location,
      priceRange: project.priceRange,
      unitType: unit?.type,
      size:
        unit?.size ||
        [unit?.superBuiltUp, unit?.carpetArea].filter(Boolean).join(" / "),
      price: unit?.price,
    }),
    [project, projectId, projectSlug],
  );

  useEffect(() => {
    if (!isTabActive || !projectId) return;
    trackFloorPlanSectionOpen(metaBase());
    startFloorPlanDwellTracking(projectId);
    return () => stopFloorPlanDwellTracking(projectId);
  }, [isTabActive, projectId, metaBase]);

  const onFloorPlanTap = (unit: UnitConfigItem) => {
    const trackingUnit = {
      type: unit.type,
      size: unit.size || "",
      price: unit.price || "",
    };
    trackFloorPlanInteraction(metaBase(unit), "image_click", trackingUnit);
    // Real plan image → open viewer; missing plan → lead/login form.
    if (String(unit.floorPlanUrl || "").trim()) {
      setViewerUnit(unit);
      return;
    }
    onGrabLowestCost?.();
  };

  const floorPlanViewer = (
    <Dialog
      open={Boolean(viewerUnit && viewerSrc)}
      onOpenChange={(next) => {
        if (!next) setViewerUnit(null);
      }}
    >
      <DialogContent
        hideClose
        flush
        onWheel={() => setViewerUnit(null)}
        className="max-h-[min(92dvh,calc(100dvh-1rem))] max-w-[min(96vw,56rem)] gap-0 overflow-visible border-none bg-transparent p-0 shadow-none sm:rounded-2xl"
      >
        <DialogTitle className="sr-only">{viewerTitle}</DialogTitle>
        <div className="relative overflow-hidden rounded-2xl bg-[#1a1410] text-white shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#1a1410]/95 px-4 py-3 backdrop-blur-sm">
            <p className="truncate font-display text-base font-semibold">
              {viewerTitle}
            </p>
            <DialogClose
              type="button"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1a1410] shadow-md transition hover:bg-white/90"
              aria-label="Close floor plan"
            >
              <X className="h-5 w-5" strokeWidth={2.5} />
            </DialogClose>
          </div>

          <div className="relative flex max-h-[min(70dvh,640px)] min-h-[240px] items-center justify-center bg-black/40 p-3 sm:p-5">
            {viewerSrc ? (
              <img
                src={viewerSrc}
                alt={
                  String(viewerUnit?.floorPlanAlt || "").trim() || viewerTitle
                }
                className="max-h-[min(64dvh,600px)] w-full object-contain"
              />
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3">
            <p className="font-body text-xs text-white/70">
              {getProjectPublicName(project)}
            </p>
            <DialogClose
              type="button"
              className="rounded-full bg-white px-4 py-2.5 font-body text-xs font-bold text-[#1a1410] transition hover:bg-white/90"
            >
              Close
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  const shellClass = embedded
    ? "w-full"
    : "rounded-3xl border border-border bg-card px-5 py-7 md:px-9 md:py-9";

  if (!units.length && !showMasterPlanCard) {
    return (
      <section
        className={
          embedded
            ? "w-full py-4 text-center"
            : "rounded-3xl border border-border bg-card px-6 py-10 text-center md:px-10"
        }
      >
        {!embedded ? (
          <h2 className="font-display text-2xl font-medium md:text-3xl">
            {sectionTitle}
          </h2>
        ) : null}
        <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
          Configurations for this project are being updated.
        </p>
      </section>
    );
  }

  if (layout === "cards") {
    return (
      <>
        <section className={cn(shellClass, "py-0")}>
          <ProjectLandingSectionHead
            align="left"
            title={sectionTitle}
            lead={sectionLead}
            action={
              priceSheetUrl ? (
                <a
                  href={priceSheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackFloorPlanInteraction(
                      metaBase(),
                      "price_sheet_download",
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 font-body text-xs font-bold text-primary-foreground hover:bg-primary/90"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden />
                  Price Sheet
                </a>
              ) : null
            }
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {showMasterPlanCard && masterPlan ? (
              <MasterPlanCard masterPlan={masterPlan} project={project} />
            ) : null}
            {displayedUnits.map((unit, index) => (
              <UnitPlanCard
                key={`${unit.type}-${unit.superBuiltUp}-${unit.carpetArea}-${unit.size}-${index}`}
                unit={unit}
                project={project}
                badge={
                  index === 0 && !showMasterPlanCard
                    ? "Most Popular"
                    : index === visibleUnits.length - 1 &&
                        visibleUnits.length > 2
                      ? "Premium"
                      : undefined
                }
                onOpen={onFloorPlanTap}
                onGrabLowestCost={onGrabLowestCost}
                grabLabel={grabLabel}
                onVisible={(u) =>
                  trackFloorPlanInteraction(metaBase(u), "card_view", {
                    type: u.type,
                    size: u.size || "",
                    price: u.price || "",
                  })
                }
              />
            ))}
          </div>

          {hasMore ? (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e5dbd0] bg-card px-5 py-2.5 font-body text-sm font-bold text-foreground transition hover:border-primary hover:text-primary"
              >
                {showAll ? (
                  <>
                    Show less <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Show more ({hiddenCardCount} more)
                    <ChevronDown className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          ) : null}
        </section>
        {floorPlanViewer}
      </>
    );
  }

  return (
    <>
      <section className={shellClass}>
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 bg-secondary px-4 py-3.5 sm:px-5">
            <h3 className="font-display text-lg font-bold text-primary sm:text-xl">
              {sectionTitle}
            </h3>
            {priceSheetUrl ? (
              <a
                href={priceSheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackFloorPlanInteraction(metaBase(), "price_sheet_download")
                }
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
              >
                <Download className="h-4 w-4" aria-hidden />
                Price Sheet
              </a>
            ) : null}
          </div>

          <div className="px-4 pt-4 sm:px-5">
            <div
              className="flex gap-6 overflow-x-auto border-b border-border/40 pb-0 [-webkit-overflow-scrolling:touch]"
              role="tablist"
              aria-label="Unit configuration"
            >
              {pills.map((pill) => {
                const active = activePill === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActivePill(pill);
                      trackFloorPlanInteraction(
                        { ...metaBase(), unitType: pill },
                        "bhk_change",
                      );
                    }}
                    className={cn(
                      "shrink-0 border-b-[3px] pb-2.5 text-sm font-bold transition-colors sm:text-base",
                      active
                        ? "border-primary text-primary"
                        : "border-transparent text-primary/45 hover:text-primary",
                    )}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 px-4 py-4 sm:px-5 sm:py-5">
            {visibleUnits.map((unit, index) => {
              const unitLabel = formatUnitBhkLabel(unit.type);
              const { superBuiltUp, carpetArea } = resolveUnitAreas(unit);
              return (
                <button
                  key={`${unit.type}-${unit.superBuiltUp}-${unit.carpetArea}-${unit.size}-${index}`}
                  type="button"
                  onClick={() => onFloorPlanTap(unit)}
                  className="group flex w-full items-center justify-between gap-3 rounded-full bg-primary px-4 py-3.5 text-left text-primary-foreground shadow-sm transition hover:bg-primary/92"
                  aria-label={`View ${unit.type} floor plan for ${project.name}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold leading-snug sm:text-[15px]">
                      {unitLabel}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-primary-foreground/90 sm:text-[13px]">
                      <span className="font-medium text-primary-foreground/80">
                        SBA:
                      </span>{" "}
                      <span className="font-bold">{superBuiltUp}</span>
                      <span
                        className="mx-2 font-light text-primary-foreground/45"
                        aria-hidden
                      >
                        |
                      </span>
                      <span className="font-medium text-primary-foreground/80">
                        CA:
                      </span>{" "}
                      <span className="font-bold">{carpetArea}</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
      {floorPlanViewer}
    </>
  );
}
