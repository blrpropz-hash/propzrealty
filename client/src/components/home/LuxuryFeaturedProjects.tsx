import { Link } from "react-router-dom";
import { ArrowRight, Building2, Home, LandPlot } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { LuxuryHeading, LuxurySection } from "@/components/home/LuxurySection";
import LuxuryProjectCard from "@/components/home/LuxuryProjectCard";
import type { Project } from "@/services/projectService";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";

const ROWS: { key: string; title: string; icon: LucideIcon; href: string; filter: (p: Project) => boolean }[] = [
  { key: "apartment", title: "Apartments", icon: Building2, href: "/projects?type=apartment", filter: (p) => p.type === "apartment" },
  { key: "villa", title: "Luxury Villas", icon: Home, href: "/projects?type=villa", filter: (p) => p.type === "villa" },
  { key: "plot", title: "Premium Plots", icon: LandPlot, href: "/projects?type=plot", filter: (p) => p.type === "plot" },
];

type Props = {
  projects: Project[];
  isShortlisted: (id: string) => boolean;
  onShortlist: (id: string) => void;
  isInCompare: (id: string) => boolean;
  onToggleCompare: (p: Project) => void;
  section?: HomeSectionConfig;
};

export default function LuxuryFeaturedProjects(props: Props) {
  const copy = sectionCopy(props.section, "featured");
  return (
    <LuxurySection backgroundImageUrl={copy.backgroundImageUrl || undefined}>
      <LuxuryHeading
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.description ? `${copy.subtitle} ${copy.description}`.trim() : copy.subtitle}
      />
      <div className="space-y-8">
        {ROWS.map((row) => {
          const list = props.projects.filter(row.filter).slice(0, 10);
          if (!list.length) return null;
          const Icon = row.icon;
          return (
            <div key={row.key}>
              <Carousel opts={{ align: "start", dragFree: false }} className="relative">
                <div className="mb-3 flex items-end justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-luxury-accent" />
                    <h3 className="font-display text-xl font-semibold text-luxury-heading sm:text-2xl">{row.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <CarouselPrevious className="static relative left-auto right-auto top-auto h-9 w-9 translate-x-0 translate-y-0 border-luxury-border bg-white text-luxury-heading shadow-sm hover:bg-luxury-bg" />
                    <CarouselNext className="static relative left-auto right-auto top-auto h-9 w-9 translate-x-0 translate-y-0 border-luxury-border bg-white text-luxury-heading shadow-sm hover:bg-luxury-bg" />
                    <Link to={row.href} className="ml-1 hidden items-center gap-1 text-sm font-semibold text-luxury-primary sm:inline-flex">
                      {copy.ctaText || "View all"} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
                <CarouselContent className="-ml-3">
                  {list.map((project) => (
                    <CarouselItem
                      key={String(project.id || project._id)}
                      className="basis-[calc(50%-0.375rem)] pl-3 sm:basis-[calc(50%-0.375rem)] md:basis-[calc(33.333%-0.5rem)] lg:basis-[calc(16.666%-0.625rem)]"
                    >
                      <div className="h-full">
                        <LuxuryProjectCard
                          project={project}
                          isShortlisted={props.isShortlisted(String(project.id || project._id || ""))}
                          onShortlist={props.onShortlist}
                          isInCompare={props.isInCompare(String(project.id || project._id || ""))}
                          onToggleCompare={props.onToggleCompare}
                        />
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
            </div>
          );
        })}
      </div>
    </LuxurySection>
  );
}
