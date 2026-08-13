import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import type { HomeHeroBanner as HomeHeroBannerItem } from "@/services/settingsService";

const DEFAULT_BANNERS: HomeHeroBannerItem[] = [
  { url: "/hero/hero-bg-1280.jpg", alt: "Bengaluru skyline" },
];

type Slide = { url: string; alt: string };

export default function HomeHeroBanner() {
  const { settings } = useSiteSettings();
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = useMemo<Slide[]>(() => {
    const uploaded = (settings?.homeHeroBanners || [])
      .filter((item) => item?.url?.trim())
      .map((item) => ({
        url: item.url.trim(),
        alt: item.alt?.trim() || "Propz Realty banner",
      }));

    if (uploaded.length > 0) return uploaded;
    return DEFAULT_BANNERS;
  }, [settings?.homeHeroBanners]);

  useEffect(() => {
    if (!api) return;

    const onSelect = () => setCurrent(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api, slides.length]);

  useEffect(() => {
    if (!api || slides.length <= 1 || isPaused) return;

    const timer = window.setInterval(() => {
      api.scrollNext();
    }, 5000);

    return () => window.clearInterval(timer);
  }, [api, isPaused, slides.length]);

  return (
    <section
      className="relative w-full overflow-hidden bg-background"
      aria-label="Homepage banners"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <h1 className="sr-only">Propz Realty — Buy direct from developers in Bengaluru</h1>

      <Carousel setApi={setApi} opts={{ loop: slides.length > 1 }} className="w-full">
        <CarouselContent className="ml-0">
          {slides.map((slide, index) => (
            <CarouselItem key={`${slide.url}-${index}`} className="basis-full pl-0">
              <div className="relative aspect-[16/7] w-full min-h-[220px] max-h-[min(52vh,640px)] sm:min-h-[280px] md:aspect-[21/8]">
                <picture>
                  {slide.url.endsWith(".webp") ? null : (
                    <source
                      srcSet={slide.url.replace(/\.(jpe?g|png)$/i, ".webp")}
                      type="image/webp"
                    />
                  )}
                  <img
                    src={slide.url}
                    alt={slide.alt}
                    className="h-full w-full object-cover object-center"
                    fetchPriority={index === 0 ? "high" : "auto"}
                    loading={index === 0 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </picture>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {slides.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() => api?.scrollPrev()}
            className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/50 bg-black/30 p-2 text-white backdrop-blur-sm transition hover:bg-black/50 md:left-5"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => api?.scrollNext()}
            className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/50 bg-black/30 p-2 text-white backdrop-blur-sm transition hover:bg-black/50 md:right-5"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-2">
            {slides.map((slide, index) => (
              <button
                key={`dot-${slide.url}-${index}`}
                type="button"
                aria-label={`Go to banner ${index + 1}`}
                onClick={() => api?.scrollTo(index)}
                className={`h-2 w-2 rounded-full transition md:h-2.5 md:w-2.5 ${
                  current === index ? "bg-white" : "bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
