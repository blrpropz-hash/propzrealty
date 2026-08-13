import { lazy, Suspense, useEffect, useState } from "react";
import { Search } from "lucide-react";
import type { Project } from "@/services/projectService";
import { toast } from "@/hooks/use-toast";

const CustomSearchModal = lazy(() => import("@/components/leads/CustomSearchModal"));

type Props = {
  project: Project;
};

/** Desktop floating Custom Search button (after hero scroll). */
export default function ProjectLandingEnquire({ project }: Props) {
  const [showCustomSearch, setShowCustomSearch] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);

  useEffect(() => {
    const hero = document.getElementById("project-hero-media");
    if (!hero) {
      setHeroVisible(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setHeroVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, [project.id, project._id]);

  if (heroVisible) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setShowCustomSearch(true)}
        className="fixed bottom-8 right-6 z-40 hidden items-center gap-2 rounded-full bg-primary px-5 py-3 font-body text-sm font-bold text-primary-foreground shadow-[0_8px_28px_rgba(110,9,1,0.32)] transition hover:bg-primary/92 hover:shadow-[0_10px_32px_rgba(110,9,1,0.38)] lg:inline-flex"
        aria-label="Open Custom Search"
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        Custom Search
      </button>

      {showCustomSearch ? (
        <Suspense fallback={null}>
          <CustomSearchModal
            open={showCustomSearch}
            onClose={() => setShowCustomSearch(false)}
            context={{
              leadSource: "Project Floating - Custom Search",
              pageType: "project",
              projectId: String(project.id),
              projectName: project.name,
              location: project.location || project.area,
              submitLabel: "Find My Property",
            }}
            onSuccess={() => {
              setShowCustomSearch(false);
              toast({
                title: "Request received",
                description: "Our Property Expert will contact you shortly.",
              });
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
