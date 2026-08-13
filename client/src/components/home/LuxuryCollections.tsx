import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { LuxuryHeading, LuxurySection } from "@/components/home/LuxurySection";
import LuxuryProjectCard from "@/components/home/LuxuryProjectCard";
import type { Project } from "@/services/projectService";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";
import { parsePriceRange } from "@/lib/filterProjects";

/** Starting price above ₹2 Cr (price filters use lakhs). */
const LUXURY_MIN_LAKHS = 200;

function isAbove2Cr(project: Project): boolean {
  const [minLakhs] = parsePriceRange(project.priceRange || project.price || "");
  return Number.isFinite(minLakhs) && minLakhs > LUXURY_MIN_LAKHS;
}

const COLLECTIONS = [
  {
    key: "featured",
    title: "Trending",
    href: "/projects",
    pick: (projects: Project[]) => {
      const flagged = projects.filter((p) => p.isFeatured);
      return (flagged.length ? flagged : projects).slice(0, 8);
    },
  },
  {
    key: "luxury",
    title: "Luxury Residences",
    href: "/projects?priceMin=200",
    pick: (projects: Project[]) => {
      const flagged = projects.filter((p) => p.isLuxury);
      const above2Cr = projects.filter(isAbove2Cr);
      // Prefer admin-marked Luxury; always merge in above-₹2 Cr projects.
      const map = new Map<string, Project>();
      for (const p of [...flagged, ...above2Cr]) {
        const id = String(p.id || p._id || p.slug || p.name);
        if (!map.has(id)) map.set(id, p);
      }
      return [...map.values()]
        .sort((a, b) => parsePriceRange(b.priceRange)[0] - parsePriceRange(a.priceRange)[0])
        .slice(0, 8);
    },
  },
  {
    key: "launch",
    title: "New Launches",
    href: "/projects?status=New+Launch",
    pick: (projects: Project[]) => {
      const flagged = projects.filter((p) => p.isNewLaunch);
      const byStatus = projects.filter((p) => p.status === "New Launch");
      return (flagged.length ? flagged : byStatus).slice(0, 8);
    },
  },
];

type Props = {
  projects: Project[];
  isShortlisted: (id: string) => boolean;
  onShortlist: (id: string) => void;
  isInCompare: (id: string) => boolean;
  onToggleCompare: (p: Project) => void;
  section?: HomeSectionConfig;
};

export default function LuxuryCollections(props: Props) {
  const copy = sectionCopy(props.section, "collections");
  const subtitleNode = copy.description ? (
    <>
      {copy.subtitle}
      {copy.subtitle ? <br /> : null}
      {copy.description}
    </>
  ) : copy.subtitle.includes("commute") ? (
    <>
      More than a property portal, Propz Realty is your private property advisor. We take the time to understand your budget, commute,
      <br />
      family priorities, and lifestyle before creating a personalized shortlist and arranging visits only to the most suitable homes.
    </>
  ) : (
    copy.subtitle
  );

  return (
    <LuxurySection backgroundImageUrl={copy.backgroundImageUrl || undefined}>
      <LuxuryHeading
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={subtitleNode}
        subtitleClassName="max-w-none"
      />
      <div className="space-y-8">
        {COLLECTIONS.map((collection) => {
          const list = collection.pick(props.projects);
          if (!list.length) return null;

          return (
            <div key={collection.key}>
              <Carousel opts={{ align: "start", dragFree: false }} className="relative">
                <div className="mb-3 flex items-end justify-between gap-3">
                  <h3 className="font-display text-xl font-semibold text-luxury-heading sm:text-2xl">{collection.title}</h3>
                  <div className="flex items-center gap-2">
                    <CarouselPrevious className="static relative left-auto right-auto top-auto h-9 w-9 translate-x-0 translate-y-0 border-luxury-border bg-white text-luxury-heading shadow-sm hover:bg-luxury-bg" />
                    <CarouselNext className="static relative left-auto right-auto top-auto h-9 w-9 translate-x-0 translate-y-0 border-luxury-border bg-white text-luxury-heading shadow-sm hover:bg-luxury-bg" />
                    <Link
                      to={collection.href || copy.ctaLink || "/projects"}
                      className="ml-1 hidden items-center gap-1 text-sm font-semibold text-luxury-primary sm:inline-flex"
                    >
                      {copy.ctaText || "View collection"} <ArrowRight className="h-4 w-4" />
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
