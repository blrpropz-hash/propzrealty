import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Calendar,
  Check,
  Shield,
  Landmark,
  Download,
  FileText,
  MapPin,
} from "lucide-react";
import type { Project } from "@/services/projectService";
import { cn } from "@/lib/utils";
import { processImageSrc } from "@/lib/imageUtils";
import { LANDING_HERO_FRAME, LANDING_INNER } from "@/lib/projectLandingLayout";
import ProjectHeroLocationBar from "@/components/projects/ProjectHeroLocationBar";

type Props = {
  project: Project;
  displayName: string;
  heroTitle: string;
  heroSubtitle?: string;
  showHeroSubtitle?: boolean;
  heroTitleIsLong?: boolean;
  galleryImages: string[];
  galleryAlts?: string[];
  priceSheetUrl?: string;
  isShortlisted: boolean;
  isInCompare: boolean;
  onToggleShortlist: () => void;
  onToggleCompare: () => void;
  onBookVisit: () => void;
  onWhatsApp: () => void;
  onDownloadBrochure: () => void;
};

export default function ProjectLandingHero({
  project,
  displayName,
  heroTitle,
  galleryImages,
  galleryAlts = [],
  priceSheetUrl,
  isShortlisted,
  isInCompare: _isInCompare,
  onToggleShortlist,
  onToggleCompare: _onToggleCompare,
  onBookVisit,
  onWhatsApp,
  onDownloadBrochure,
}: Props) {
  const images = useMemo(() => {
    const list = galleryImages.filter(Boolean);
    if (list.length) return list;
    const fallback = processImageSrc(project.image);
    return fallback ? [fallback] : [];
  }, [galleryImages, project.image]);

  const [index, setIndex] = useState(0);
  const count = images.length;
  const moreCount = Math.max(0, count - 5);

  useEffect(() => {
    setIndex(0);
  }, [project.id, project._id, count]);

  useEffect(() => {
    if (count < 2) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % count),
      5200,
    );
    return () => window.clearInterval(timer);
  }, [count]);

  const goPrev = () => setIndex((i) => (i - 1 + count) % count);
  const goNext = () => setIndex((i) => (i + 1) % count);

  const location = String(project.location || "").trim();
  const amenityCount = (project.amenities || []).filter(Boolean).length;

  const metaChips = [
    project.type ? String(project.type) : null,
    project.sizes ? String(project.sizes) : null,
    project.possession ? `Possession ${project.possession}` : null,
    project.rera ? "RERA" : null,
  ]
    .filter(Boolean)
    .map((label) => ({ label: label as string }));

  const bullets = [
    project.sizes ? `${project.sizes} homes` : null,
    amenityCount > 0 ? `${amenityCount}+ amenities` : null,
    project.rera ? "RERA approved project" : null,
    project.status ? String(project.status) : null,
  ].filter(Boolean) as string[];

  const altFor = (i: number) =>
    galleryAlts[i] || `${displayName} — ${location || "Bengaluru"}`;

  return (
    <section className="relative overflow-hidden bg-background text-primary">
      {/* Gallery — mobile: original full-width carousel; desktop: 2-column mosaic */}
      <div id="project-hero-media">
        {/* Mobile: same as before — single carousel, arrows, dots */}
        <div className={cn("md:hidden", LANDING_HERO_FRAME, "bg-[#1a100e]")}>
          {count > 0 ? (
            <figure className="absolute inset-0 m-0">
              <img
                key={images[index]}
                src={images[index]}
                alt={altFor(index)}
                className="h-full w-full object-cover object-center"
                fetchPriority="high"
                decoding="async"
              />
            </figure>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-primary/40 font-body text-sm text-white">
              Gallery coming soon
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a100e]/30 via-transparent to-black/15" />

          {location ? <ProjectHeroLocationBar location={location} /> : null}

          <div className="absolute right-3 top-3 z-[3] flex gap-2 sm:right-4 sm:top-4">
            <button
              type="button"
              onClick={onToggleShortlist}
              className="pointer-events-auto rounded-full border border-white/40 bg-white/90 p-2.5 text-foreground shadow-sm"
              aria-label="Shortlist"
            >
              <Heart
                className={cn(
                  "h-4 w-4",
                  isShortlisted && "fill-primary text-primary",
                )}
              />
            </button>
          </div>

          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous"
                className="absolute left-3 top-1/2 z-[3] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next"
                className="absolute right-3 top-1/2 z-[3] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-14 left-0 right-0 z-[3] flex justify-center gap-1.5">
                {images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setIndex(i)}
                    className={cn(
                      "h-2 rounded-full transition-all",
                      i === index ? "w-5 bg-white" : "w-2 bg-white/55",
                    )}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>

        {/* Desktop: full-bleed 2-column gallery — no side margins */}
        <div className="hidden w-full md:block">
          {count > 0 ? (
            <div className="grid h-[min(38vw,560px)] grid-cols-[1.35fr_1fr] gap-0.5 overflow-hidden">
              <div className="relative h-full overflow-hidden bg-[#1a100e]">
                <img
                  src={images[index] ?? images[0]}
                  alt={altFor(index)}
                  className="h-full w-full object-cover object-center"
                  fetchPriority="high"
                  decoding="async"
                />
                {count > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous"
                      className="absolute left-2 top-1/2 z-[2] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next"
                      className="absolute right-2 top-1/2 z-[2] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                ) : null}
                {location ? <ProjectHeroLocationBar location={location} /> : null}
              </div>

              <div className="grid h-full grid-cols-2 grid-rows-2 gap-1.5">
                {[1, 2, 3, 4].map((slot) => {
                  const img = images[slot];
                  const isLast = slot === 4;
                  const showMore = isLast && moreCount > 0;
                  if (!img) {
                    return (
                      <div key={slot} className="bg-background" aria-hidden />
                    );
                  }
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setIndex(slot)}
                      className={cn(
                        "relative overflow-hidden bg-[#1a100e]",
                        index === slot && "ring-2 ring-primary ring-offset-1",
                      )}
                      aria-label={
                        showMore
                          ? `Show gallery image ${slot + 1} of ${count}`
                          : `Show gallery image ${slot + 1}`
                      }
                    >
                      <img
                        src={img}
                        alt={altFor(slot)}
                        className={cn(
                          "h-full w-full object-cover object-center",
                          showMore && "brightness-50",
                        )}
                        loading="lazy"
                        decoding="async"
                      />
                      {showMore ? (
                        <span className="absolute inset-0 flex items-center justify-center font-body text-base font-bold text-white">
                          + {moreCount + 1} more
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex h-52 items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground">
              Gallery coming soon
            </div>
          )}
        </div>
      </div>

      {/* Info band — below gallery, compact */}
      <div className="relative border-b border-border bg-background">
        <div className={`${LANDING_INNER} py-4 sm:py-5`}>
          <nav
            aria-label="Breadcrumb"
            className="flex max-w-full items-center gap-1.5 font-body text-xs text-primary/70"
          >
            <Link to="/" className="hover:text-primary">
              Home
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />
            <Link to="/projects" className="hover:text-primary">
              Projects
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />
            <span className="truncate text-primary">{displayName}</span>
          </nav>

          <span className="mt-2 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 font-body text-[11px] font-semibold tracking-wide text-primary sm:text-xs">
            ★ {project.status || "New Launch"} · Limited inventory
          </span>

          <h1 className="mt-2 max-w-3xl font-display text-[clamp(1.65rem,3.6vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-primary">
            {heroTitle}
          </h1>

          {location ? (
            <div className="mt-1.5 flex items-center gap-1.5 font-body text-[0.9rem] text-primary/80">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="line-clamp-1">{location}</span>
            </div>
          ) : null}

          {metaChips.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {metaChips.map((chip) => (
                <span
                  key={chip.label}
                  className="rounded-full border border-primary/20 bg-card px-2.5 py-0.5 font-body text-[11px] font-semibold capitalize text-primary"
                >
                  {chip.label}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-end lg:gap-6">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onBookVisit}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 font-body text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
              >
                <Calendar className="h-4 w-4" />
                Talk to Advisor
              </button>
              <button
                type="button"
                onClick={onDownloadBrochure}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-primary/30 bg-card px-4 py-2 font-body text-sm font-bold text-primary transition hover:border-primary hover:bg-primary/5"
              >
                <Download className="h-4 w-4" />
                Brochure
              </button>
              {priceSheetUrl ? (
                <a
                  href={priceSheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-primary/30 bg-card px-4 py-2 font-body text-sm font-bold text-primary transition hover:border-primary hover:bg-primary/5"
                >
                  <FileText className="h-4 w-4" />
                  Price Sheet
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onWhatsApp}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-primary/30 bg-card px-4 py-2 font-body text-sm font-bold text-primary transition hover:border-primary hover:bg-primary/5"
                >
                  <MessageCircle className="h-4 w-4" />
                  Get Price
                </button>
              )}
            </div>

            {bullets.length > 0 ? (
              <ul className="grid list-none grid-cols-1 gap-1.5 sm:grid-cols-2">
                {bullets.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 font-body text-[0.85rem] font-medium leading-snug text-primary"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-primary/15 pt-2.5 font-body text-[0.75rem] text-primary/75">
            <span className="inline-flex items-center gap-1.5">
              <Landmark className="h-3.5 w-3.5 text-primary" /> Bank loan friendly
            </span>
            {project.rera ? (
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-primary" /> RERA verified
              </span>
            ) : null}
            {project.possession ? (
              <span>Possession {project.possession}</span>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
