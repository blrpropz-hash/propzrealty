import { Link } from "react-router-dom";
import { ArrowRight, Building2 } from "lucide-react";
import { LuxuryHeading, LuxurySection } from "@/components/home/LuxurySection";
import { buildDeveloperSummaries, isLodhaDeveloper } from "@/lib/developerDirectory";
import type { Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";

type Props = { projects: Project[]; section?: HomeSectionConfig };

export default function LuxuryBuilders({ projects, section }: Props) {
  const developers = buildDeveloperSummaries(projects).slice(0, 12);
  const copy = sectionCopy(section, "builders");

  return (
    <LuxurySection backgroundImageUrl={copy.backgroundImageUrl || undefined}>
      <Carousel opts={{ align: "start", dragFree: false }} className="relative">
        <div className="mb-3 flex items-end justify-between gap-4">
          <LuxuryHeading
            eyebrow={copy.eyebrow}
            title={copy.title}
            subtitle={copy.description ? `${copy.subtitle} ${copy.description}`.trim() : copy.subtitle}
            className="mb-0"
          />
          <div className="flex shrink-0 items-center gap-2 pb-1">
            <CarouselPrevious className="static relative left-auto right-auto top-auto h-9 w-9 translate-x-0 translate-y-0 border-luxury-border bg-white text-luxury-heading shadow-sm hover:bg-luxury-bg" />
            <CarouselNext className="static relative left-auto right-auto top-auto h-9 w-9 translate-x-0 translate-y-0 border-luxury-border bg-white text-luxury-heading shadow-sm hover:bg-luxury-bg" />
            <Link
              to={copy.ctaLink || "/developers"}
              className="ml-1 hidden items-center gap-1 text-sm font-semibold text-luxury-primary sm:inline-flex"
            >
              {copy.ctaText || "View all"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <CarouselContent className="-ml-3">
          {developers.map((dev) => (
            <CarouselItem
              key={dev.slug}
              className="basis-[calc(50%-0.375rem)] pl-3 sm:basis-[calc(50%-0.375rem)] md:basis-[calc(33.333%-0.5rem)] lg:basis-[calc(16.666%-0.625rem)]"
            >
              <Link to={`/developers/${dev.slug}`} className="block h-full">
                <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-luxury-border bg-white transition hover:border-luxury-primary/30">
                  <div className="relative aspect-[16/10] overflow-hidden bg-white">
                    {dev.coverImage ? (
                      <img
                        src={processImageSrc(dev.coverImage)}
                        alt={dev.name}
                        className={
                          isLodhaDeveloper(dev.name)
                            ? "h-full w-full object-contain object-center p-4 transition duration-500 hover:scale-[1.02]"
                            : "h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                        }
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Building2 className="h-8 w-8 text-luxury-muted/45" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <h3 className="line-clamp-1 font-display text-base font-semibold text-luxury-heading">
                      {dev.name}
                    </h3>
                    <p className="text-xs text-luxury-muted">{dev.projectCount} projects</p>
                    <p className="mt-auto inline-flex items-center gap-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-luxury-primary">
                      View portfolio <ArrowRight className="h-3 w-3" />
                    </p>
                  </div>
                </article>
              </Link>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <div className="mt-4 text-center sm:hidden">
        <Link
          to={copy.ctaLink || "/developers"}
          className="inline-flex items-center gap-1 text-sm font-semibold text-luxury-primary"
        >
          {copy.ctaText || "Browse all builders"} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </LuxurySection>
  );
}
