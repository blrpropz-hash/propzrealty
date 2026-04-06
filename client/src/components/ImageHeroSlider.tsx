import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";

type HeroSlide = {
  image: string;
  alt: string;
};

type ImageHeroSliderProps = {
  slides: HeroSlide[];
  children?: ReactNode;
  autoPlayMs?: number;
};

export default function ImageHeroSlider({
  slides,
  children,
  autoPlayMs = 4500,
}: ImageHeroSliderProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!api) {
      return;
    }

    const onSelect = () => setCurrent(api.selectedScrollSnap());

    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  useEffect(() => {
    if (!api || slides.length <= 1 || isPaused) {
      return;
    }

    const timer = window.setInterval(() => {
      api.scrollNext();
    }, autoPlayMs);

    return () => window.clearInterval(timer);
  }, [api, autoPlayMs, isPaused, slides.length]);

  return (
    <section
      className="relative h-[70vh] min-h-[500px]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <Carousel setApi={setApi} opts={{ loop: true }} className="h-full">
        <CarouselContent className="h-full">
          {slides.map((slide) => (
            <CarouselItem key={slide.image} className="h-[70vh] min-h-[500px] pl-0">
              <div className="relative h-full w-full">
                <img
                  src={slide.image}
                  alt={slide.alt}
                  className="h-full w-full object-cover"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/55 to-black/35" />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {slides.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => api?.scrollPrev()}
            className="absolute left-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/40 bg-black/25 p-2 text-white backdrop-blur-sm transition hover:bg-black/40"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => api?.scrollNext()}
            className="absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/40 bg-black/25 p-2 text-white backdrop-blur-sm transition hover:bg-black/40"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      ) : null}

      <div className="pointer-events-none absolute inset-0">
        <div className="container flex h-full items-center">
          <div className="pointer-events-auto max-w-4xl text-white">{children}</div>
        </div>
      </div>

      {slides.length > 1 ? (
        <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 gap-2">
          {slides.map((slide, index) => (
            <button
              key={`${slide.image}-${index}`}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => api?.scrollTo(index)}
              className={`h-2.5 w-2.5 rounded-full transition ${
                current === index ? "bg-white" : "bg-white/45 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
