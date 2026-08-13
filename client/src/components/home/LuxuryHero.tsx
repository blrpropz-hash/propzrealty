import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getPublicHeroSlides, type HeroSlide } from "@/services/heroSlideService";
import { cn } from "@/lib/utils";
import { runWhenIdle } from "@/lib/deferIdle";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";

const AUTO_PLAY_MS = 6000;

/**
 * Desktop: exact 2560×1080 frame. Image uses object-cover to fill the band.
 */
const HERO_FRAME =
  "relative mx-auto w-full max-w-[2560px] aspect-[2560/1080] max-h-[1080px] overflow-hidden bg-[#F5ECDD]";

type DisplaySlide = HeroSlide & { isFallback?: boolean };

const STARTER_BANNER_URLS = [
  "/hero/banners/banner-01.png",
  "/hero/banners/banner-02.png",
];

/** Image-only fallbacks until admin publishes slides. */
const BANNER_FALLBACK_SLIDES: DisplaySlide[] = STARTER_BANNER_URLS.map((url, index) => ({
  _id: `banner-fallback-${index + 1}`,
  desktopImageUrl: url,
  mobileImageUrl: url,
  heading: "",
  subtitle: "",
  cta1Label: "",
  cta1Url: "",
  cta2Label: "",
  cta2Url: "",
  overlayStrength: 0,
  textAlignment: "left",
  animationType: "fade",
  sortOrder: index,
  isEnabled: true,
  showText: false,
  isFallback: true,
}));

function slideImageUrl(slide: DisplaySlide) {
  return (slide.desktopImageUrl || slide.mobileImageUrl || "").trim();
}

function hasTagline(slide: DisplaySlide) {
  return slide.showText === true && Boolean(slide.heading?.trim());
}

function slideHref(slide: DisplaySlide) {
  const url = slide.cta1Url?.trim();
  return url && url !== "#" ? url : "";
}

type Props = { section?: HomeSectionConfig };

export default function LuxuryHero({ section }: Props = {}) {
  const copy = sectionCopy(section, "hero");
  const [slides, setSlides] = useState<DisplaySlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    runWhenIdle(() => {
      if (cancelled) return;
      const bg = copy.backgroundImageUrl?.trim();
      if (bg) {
        setSlides([
          {
            ...BANNER_FALLBACK_SLIDES[0],
            _id: "section-bg",
            desktopImageUrl: bg,
            mobileImageUrl: bg,
            heading: copy.title || "",
            subtitle: copy.subtitle || "",
            cta1Label: copy.ctaText || "",
            cta1Url: copy.ctaLink || "",
            showText: Boolean(copy.title || copy.ctaText),
            isFallback: true,
          },
        ]);
        setLoading(false);
      } else {
        setSlides(BANNER_FALLBACK_SLIDES);
        setLoading(false);
      }
      getPublicHeroSlides()
        .then((data) => {
          if (cancelled || !data?.length) return;
          // Prefer enabled admin slides from Media Library–backed Hero Slides admin.
          const enabled = data.filter((s) => s.isEnabled !== false && slideImageUrl(s as DisplaySlide));
          if (enabled.length > 0) setSlides(enabled as DisplaySlide[]);
        })
        .catch(() => {});
    }, 200);
    return () => {
      cancelled = true;
    };
  }, [copy.backgroundImageUrl, copy.title, copy.subtitle, copy.ctaText, copy.ctaLink]);

  const go = useCallback(
    (delta: number) => {
      if (slides.length <= 1) return;
      setIndex((prev) => (prev + delta + slides.length) % slides.length);
    },
    [slides.length],
  );

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => go(1), AUTO_PLAY_MS);
    return () => window.clearInterval(timer);
  }, [go, paused, slides.length, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const active = slides[index];
  const multi = slides.length > 1;

  if (loading) {
    return (
      <section className={cn("overflow-hidden", HERO_FRAME)}>
        <div className="absolute inset-0 animate-pulse bg-luxury-border/40" />
      </section>
    );
  }

  if (!active) {
    return <section className={cn("overflow-hidden", HERO_FRAME)} aria-label="Homepage banners" />;
  }

  const href = slideHref(active);
  const tagline = hasTagline(active) ? active.heading.trim() : "";
  const src = slideImageUrl(active);
  const showOverlay = (active.overlayStrength ?? 0) > 0;

  const imageLayer = (
    <motion.img
      key={`${active._id}-img`}
      src={src}
      alt={tagline || "Propz Realty banner"}
      className="absolute inset-0 h-full w-full object-cover object-center"
      initial={{ opacity: 0.92 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      fetchPriority="high"
      decoding="async"
    />
  );

  return (
    <section
      className={cn("overflow-hidden", HERO_FRAME)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        const end = e.changedTouches[0]?.clientX ?? null;
        touchStartX.current = null;
        if (start == null || end == null) return;
        const delta = end - start;
        if (Math.abs(delta) < 48) return;
        go(delta > 0 ? -1 : 1);
      }}
      aria-roledescription="carousel"
      aria-label="Homepage banners"
    >
      <h1 className="sr-only">{copy.title || "Propz Realty — Premium properties in Bengaluru"}</h1>

      <AnimatePresence mode="wait">
        <motion.div
          key={active._id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 bg-[#F5ECDD]"
        >
          {href ? (
            href.startsWith("/") ? (
              <Link to={href} className="absolute inset-0 block overflow-hidden" aria-label={tagline || "View property"}>
                {imageLayer}
              </Link>
            ) : (
              <a href={href} className="absolute inset-0 block overflow-hidden" aria-label={tagline || "View property"}>
                {imageLayer}
              </a>
            )
          ) : (
            <div className="absolute inset-0 overflow-hidden">{imageLayer}</div>
          )}

          {showOverlay ? (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent"
              style={{ opacity: Math.min(1, (active.overlayStrength ?? 0) / 40) }}
            />
          ) : null}
        </motion.div>
      </AnimatePresence>

      {tagline ? (
        <div className="pointer-events-none absolute bottom-10 left-3 z-10 md:bottom-12 md:left-6">
          <p className="max-w-xs text-[11px] font-semibold uppercase tracking-[0.22em] text-white drop-shadow md:text-xs">
            {tagline}
          </p>
        </div>
      ) : null}

      {multi ? (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(-1)}
            className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-luxury-border/80 bg-white/95 p-2 text-luxury-heading shadow-sm transition hover:bg-white md:left-4 md:p-2.5"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(1)}
            className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-luxury-border/80 bg-white/95 p-2 text-luxury-heading shadow-sm transition hover:bg-white md:right-4 md:p-2.5"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5 md:bottom-4">
            {slides.map((slide, i) => (
              <button
                key={slide._id}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-5 bg-luxury-primary" : "w-1.5 bg-luxury-primary/40 hover:bg-luxury-primary/65",
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
