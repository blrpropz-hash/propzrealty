import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type HeroSlide = {
  image: string;
  alt: string;
};

type ImageHeroSliderProps = {
  slides: HeroSlide[];
  children?: ReactNode;
  autoPlayMs?: number;
  className?: string;
};

/** Fixed px height — never vh — so mobile URL-bar / font / image load cannot resize the hero. */
const HERO_FRAME =
  "relative isolate h-[520px] w-full overflow-hidden bg-[#1a1210] md:h-[640px]";

/**
 * Background-only image rotator. Copy sits in a separate absolute overlay so
 * Embla / image decode / font metrics never change layout size.
 */
export default function ImageHeroSlider({
  slides,
  children,
  autoPlayMs = 4500,
  className,
}: ImageHeroSliderProps) {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (count <= 1 || isPaused || autoPlayMs <= 0) return;
    const timer = window.setInterval(() => {
      setCurrent((i) => (i + 1) % count);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [autoPlayMs, count, isPaused]);

  if (!count) return null;

  const go = (next: number) => {
    setCurrent(((next % count) + count) % count);
  };

  return (
    <section
      className={cn(HERO_FRAME, className)}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {slides.map((slide, index) => (
        <div
          key={`${slide.image}-${index}`}
          className={cn(
            "absolute inset-0 transition-opacity duration-700 ease-out",
            index === current ? "opacity-100" : "opacity-0",
          )}
          aria-hidden={index !== current}
        >
          <img
            src={slide.image}
            alt={slide.alt}
            width={1920}
            height={1080}
            decoding={index === 0 ? "sync" : "async"}
            fetchPriority={index === 0 ? "high" : "low"}
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/55 to-black/35" />
        </div>
      ))}

      {count > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(current - 1)}
            className="absolute left-4 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/40 bg-black/25 p-2 text-white backdrop-blur-sm transition hover:bg-black/40"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(current + 1)}
            className="absolute right-4 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/40 bg-black/25 p-2 text-white backdrop-blur-sm transition hover:bg-black/40"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      ) : null}

      <div className="pointer-events-none absolute inset-0 z-10">
        <div className="mx-auto flex h-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <div className="pointer-events-auto w-full max-w-3xl text-white">{children}</div>
        </div>
      </div>

      {count > 1 ? (
        <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 gap-2">
          {slides.map((slide, index) => (
            <button
              key={`${slide.image}-dot-${index}`}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => setCurrent(index)}
              className={cn(
                "h-2.5 w-2.5 rounded-full transition",
                current === index ? "bg-white" : "bg-white/45 hover:bg-white/70",
              )}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
