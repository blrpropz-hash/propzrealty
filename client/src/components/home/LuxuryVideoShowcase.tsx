import { Play } from "lucide-react";
import { LuxuryHeading, LuxuryGlassCard, LuxurySection } from "@/components/home/LuxurySection";
import type { Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectUrl } from "@/lib/projectUrl";
import { Link } from "react-router-dom";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";

type Props = { projects: Project[]; section?: HomeSectionConfig };

export default function LuxuryVideoShowcase({ projects, section }: Props) {
  const withVideo = projects.filter((p) => p.youtubeUrl || p.instagramReelUrl).slice(0, 3);
  if (!withVideo.length) return null;
  const copy = sectionCopy(section, "video");

  return (
    <LuxurySection alt backgroundImageUrl={copy.backgroundImageUrl || undefined}>
      <LuxuryHeading
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.description ? `${copy.subtitle} ${copy.description}`.trim() : copy.subtitle}
      />
      <div className="grid gap-5 md:grid-cols-3">
        {withVideo.map((project) => (
          <Link key={String(project.id || project._id)} to={getProjectUrl(project)}>
            <LuxuryGlassCard className="group overflow-hidden">
              <div className="relative aspect-video overflow-hidden">
                <img src={processImageSrc(project.image)} alt={project.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
                <div className="absolute inset-0 bg-black/35" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-luxury-primary shadow-lg">
                    <Play className="h-6 w-6 fill-current" />
                  </span>
                </span>
              </div>
              <div className="p-5">
                <h3 className="line-clamp-2 min-h-[3rem] font-display text-lg font-semibold text-luxury-heading">{project.name}</h3>
              </div>
            </LuxuryGlassCard>
          </Link>
        ))}
      </div>
    </LuxurySection>
  );
}
