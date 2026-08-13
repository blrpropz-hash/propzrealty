import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, type LucideIcon } from "lucide-react";
import type { Project } from "@/services/projectService";
import FeaturedListingCard from "@/components/FeaturedListingCard";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

export interface HomeCategoryCarouselProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  projects: Project[];
  viewAllHref: string;
  isShortlisted: (id: string) => boolean;
  onShortlist: (id: string) => void;
  isInCompare: (id: string) => boolean;
  onToggleCompare: (project: Project) => void;
}

export default function HomeCategoryCarousel({
  title,
  subtitle,
  icon: Icon,
  projects,
  viewAllHref,
  isShortlisted,
  onShortlist,
  isInCompare,
  onToggleCompare,
}: HomeCategoryCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [canScroll, setCanScroll] = useState(false);

  useEffect(() => {
    if (!api) return;

    const update = () => {
      setCanScroll(api.canScrollNext() || api.canScrollPrev());
    };

    update();
    api.on("select", update);
    api.on("reInit", update);

    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api, projects.length]);

  if (projects.length === 0) return null;

  return (
    <section className="[content-visibility:auto] [contain-intrinsic-size:1px_420px]">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-primary" strokeWidth={2} />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{title}</p>
          </div>
          {subtitle ? (
            <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        <Link
          to={viewAllHref}
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
        >
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="relative px-1">
        <Carousel
          setApi={setApi}
          opts={{ align: "start", dragFree: true }}
          className="w-full"
        >
          <CarouselContent className="-ml-4">
            {projects.map((project, index) => (
              <CarouselItem
                key={String(project.id || project._id)}
                className="basis-[88%] pl-4 sm:basis-[58%] md:basis-[44%] lg:basis-[32%] xl:basis-[28%]"
              >
                <FeaturedListingCard
                  project={project}
                  listIndex={index}
                  isShortlisted={isShortlisted(String(project.id || project._id || ""))}
                  onShortlist={onShortlist}
                  isInCompare={isInCompare(String(project.id || project._id || ""))}
                  onToggleCompare={onToggleCompare}
                />
              </CarouselItem>
            ))}
          </CarouselContent>
          {canScroll ? (
            <>
              <CarouselPrevious className="-left-3 hidden border-border/70 bg-card shadow-md md:flex" />
              <CarouselNext className="-right-3 hidden border-border/70 bg-card shadow-md md:flex" />
            </>
          ) : null}
        </Carousel>
      </div>
    </section>
  );
}
