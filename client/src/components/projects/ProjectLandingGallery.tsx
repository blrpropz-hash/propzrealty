import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { processImageSrc } from "@/lib/imageUtils";
import { LANDING_INNER } from "@/lib/projectLandingLayout";
import { cn } from "@/lib/utils";

type Props = {
  images: string[];
  alts?: string[];
  projectName: string;
};

/**
 * Property gallery — main viewer + thumbnail strip.
 * Medium height, premium, not oversized.
 */
export default function ProjectLandingGallery({
  images,
  alts = [],
  projectName,
}: Props) {
  const list = images.filter(Boolean).map(processImageSrc).filter(Boolean);
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActive(0);
  }, [list.join("|")]);

  useEffect(() => {
    const el = thumbRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [active]);

  useEffect(() => {
    if (!lightbox) return;
    const close = () => setLightbox(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") {
        setActive((i) => (i - 1 + list.length) % list.length);
      }
      if (e.key === "ArrowRight") {
        setActive((i) => (i + 1) % list.length);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", close, { passive: true });
    window.addEventListener("touchmove", close, { passive: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", close);
      window.removeEventListener("touchmove", close);
    };
  }, [lightbox, list.length]);

  if (list.length < 2) return null;

  const go = (dir: -1 | 1) =>
    setActive((i) => (i + dir + list.length) % list.length);

  const caption =
    alts[active]?.trim() || `${projectName} — view ${active + 1}`;

  return (
    <section id="gallery" className="scroll-mt-40 bg-background py-7 sm:py-8">
      <div className={LANDING_INNER}>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="font-body text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
              Gallery
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Project visuals
            </h2>
          </div>
          <p className="shrink-0 font-body text-xs tabular-nums text-muted-foreground">
            {active + 1} / {list.length}
          </p>
        </div>

        {/* Main viewer — capped height */}
        <div className="relative overflow-hidden rounded-2xl border border-[#e5dbd0] bg-[#1a0a08] shadow-[0_8px_28px_rgba(28,5,2,0.08)]">
          <div className="relative aspect-[16/9] max-h-[380px] w-full sm:max-h-[420px]">
            <img
              key={list[active]}
              src={list[active]}
              alt={caption}
              className="absolute inset-0 h-full w-full object-cover object-center"
              loading="lazy"
              decoding="async"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10" />

            <p className="absolute bottom-3 left-3 right-16 line-clamp-1 font-body text-xs text-white/90 sm:bottom-4 sm:left-4 sm:text-sm">
              {caption}
            </p>

            <button
              type="button"
              onClick={() => setLightbox(true)}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 font-body text-[11px] font-bold text-foreground shadow-sm transition hover:bg-white sm:bottom-4 sm:right-4"
              aria-label="View full size"
            >
              <Maximize2 className="h-3.5 w-3.5 text-primary" />
              Full view
            </button>
          </div>

          {list.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous"
                className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md transition hover:bg-white sm:left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next"
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md transition hover:bg-white sm:right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          ) : null}
        </div>

        {/* Thumbnail strip */}
        <div
          ref={thumbRef}
          className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="listbox"
          aria-label="Gallery thumbnails"
        >
          {list.map((src, i) => {
            const on = i === active;
            return (
              <button
                key={`${src}-${i}`}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => setActive(i)}
                className={cn(
                  "relative h-[64px] w-[88px] shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-[72px] sm:w-[100px]",
                  on
                    ? "border-primary shadow-[0_0_0_1px_hsl(var(--primary))]"
                    : "border-transparent opacity-75 hover:opacity-100",
                )}
              >
                <img
                  src={src}
                  alt={alts[i] || `Thumbnail ${i + 1}`}
                  className="h-full w-full object-cover object-center"
                  loading="lazy"
                  decoding="async"
                />
              </button>
            );
          })}
        </div>
      </div>

      {lightbox ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Full gallery view"
          onClick={() => setLightbox(false)}
          onWheel={() => setLightbox(false)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 z-[2] rounded-full bg-white p-2.5 text-foreground shadow-lg hover:bg-white/90"
            aria-label="Close"
            onClick={() => setLightbox(false)}
          >
            <X className="h-5 w-5" />
          </button>
          <button
            type="button"
            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:left-6"
            aria-label="Previous"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:right-6"
            aria-label="Next"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <figure
            className="flex max-h-[90vh] w-full max-w-5xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={list[active]}
              alt={caption}
              className="max-h-[80vh] w-full rounded-lg object-contain"
            />
            <figcaption className="mt-3 text-center font-body text-sm text-white/70">
              {caption}
            </figcaption>
            <p className="mt-1 font-body text-xs text-white/40">
              {active + 1} / {list.length}
            </p>
          </figure>
        </div>
      ) : null}
    </section>
  );
}
