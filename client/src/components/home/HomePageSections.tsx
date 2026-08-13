import { Suspense, lazy } from "react";
import LuxuryAreaMap from "@/components/home/LuxuryAreaMap";
import { FooterLocationDirectory } from "@/components/layout/FooterLocationDirectory";
import type { Project } from "@/services/projectService";
import { enabledHomeSections, type HomeSectionConfig } from "@/lib/homepageBuilder";

const LuxuryHero = lazy(() => import("@/components/home/LuxuryHero"));
const LuxuryCollections = lazy(() => import("@/components/home/LuxuryCollections"));
const LuxuryBuilders = lazy(() => import("@/components/home/LuxuryBuilders"));
const LuxuryFeaturedProjects = lazy(() => import("@/components/home/LuxuryFeaturedProjects"));
const LuxuryVideoShowcase = lazy(() => import("@/components/home/LuxuryVideoShowcase"));
const LuxuryJourney = lazy(() => import("@/components/home/LuxuryJourney"));
const LuxuryFaq = lazy(() => import("@/components/home/LuxuryFaq"));

function SectionFallback() {
  return (
    <div className="w-full px-[15px] py-[15px]">
      <div className="h-40 animate-pulse rounded-[22px] bg-luxury-alt" />
    </div>
  );
}

export type HomePageSectionsProps = {
  projects: Project[];
  sections?: HomeSectionConfig[] | null;
  isShortlisted: (id: string) => boolean;
  onShortlist: (id: string) => void;
  isInCompare: (id: string) => boolean;
  onToggleCompare: (p: Project) => void;
};

/**
 * Renders homepage sections from Homepage Builder config (order + enable).
 * Reuses existing Luxury* components — no redesign.
 */
export function HomePageSections({
  projects,
  sections,
  isShortlisted,
  onShortlist,
  isInCompare,
  onToggleCompare,
}: HomePageSectionsProps) {
  const ordered = enabledHomeSections(sections);
  const cardProps = { isShortlisted, onShortlist, isInCompare, onToggleCompare };

  return (
    <>
      {ordered.map((section) => {
        switch (section.id) {
          case "hero":
            return (
              <Suspense key={section.id} fallback={<SectionFallback />}>
                <LuxuryHero section={section} />
              </Suspense>
            );
          case "heatmap":
            return (
              <div key={section.id} id="areas">
                <LuxuryAreaMap projects={projects} section={section} />
              </div>
            );
          case "collections":
            return (
              <Suspense key={section.id} fallback={<SectionFallback />}>
                <LuxuryCollections projects={projects} section={section} {...cardProps} />
              </Suspense>
            );
          case "builders":
            return (
              <Suspense key={section.id} fallback={<SectionFallback />}>
                <LuxuryBuilders projects={projects} section={section} />
              </Suspense>
            );
          case "featured":
            return (
              <Suspense key={section.id} fallback={<SectionFallback />}>
                <LuxuryFeaturedProjects projects={projects} section={section} {...cardProps} />
              </Suspense>
            );
          case "video":
            return (
              <Suspense key={section.id} fallback={<SectionFallback />}>
                <LuxuryVideoShowcase projects={projects} section={section} />
              </Suspense>
            );
          case "journey":
            return (
              <Suspense key={section.id} fallback={<SectionFallback />}>
                <LuxuryJourney section={section} />
              </Suspense>
            );
          case "faq":
            return (
              <Suspense key={section.id} fallback={<SectionFallback />}>
                <LuxuryFaq section={section} />
              </Suspense>
            );
          case "footer-directory":
            return <FooterLocationDirectory key={section.id} section={section} />;
          default:
            return null;
        }
      })}
    </>
  );
}
