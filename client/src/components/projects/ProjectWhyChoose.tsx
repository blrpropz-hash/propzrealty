import {
  Building2,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Project } from "@/services/projectService";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import ProjectLandingSectionHead from "@/components/projects/ProjectLandingSectionHead";
import {
  LANDING_INNER,
  LANDING_SECTION,
} from "@/lib/projectLandingLayout";

type WhyCard = {
  icon: LucideIcon;
  title: string;
  body: string;
};

type Props = {
  project: Project;
  title?: string;
  lead?: string;
  /** CMS cards — when empty, auto-generated from project fields. */
  cards?: { title: string; body: string }[];
};

function buildWhyCards(project: Project): WhyCard[] {
  const name = getProjectPublicName(project);
  const amenityCount = (project.amenities || []).filter(Boolean).length;
  const developer =
    String(project.developer || project.builder || "").trim() ||
    "Trusted developer";
  const location = String(
    project.location || project.area || "Bengaluru",
  ).trim();
  const sizes = String(project.sizes || "").trim();
  const possession = String(project.possession || "").trim();
  const rera = String(project.rera || "").trim();

  return [
    {
      icon: Users,
      title: "Family-ready layouts",
      body: sizes
        ? `${sizes} configurations designed for growing families at ${name}.`
        : `Thoughtfully planned homes at ${name} for everyday family living.`,
    },
    {
      icon: Building2,
      title: "Trusted developers",
      body: `By ${developer} — a recognized name delivering landmarks across Bengaluru.`,
    },
    {
      icon: MapPin,
      title: "Unbeatable location",
      body: `Minutes from everyday needs around ${location} — schools, work hubs and essentials.`,
    },
    {
      icon: TrendingUp,
      title: "Smart investment",
      body: possession
        ? `Strong micro-market demand with possession timed around ${possession}.`
        : "High rental demand and appreciation potential in a growth corridor.",
    },
    {
      icon: Sparkles,
      title:
        amenityCount > 0 ? `${amenityCount}+ amenities` : "Lifestyle amenities",
      body:
        amenityCount > 0
          ? `Clubhouse, leisure and recreation curated across ${amenityCount}+ amenities on site.`
          : "Clubhouse, leisure and recreation spaces designed for active living.",
    },
    {
      icon: ShieldCheck,
      title: rera ? "Vastu and RERA" : "Transparent buying",
      body: rera
        ? `RERA approved with clear documentation and guided site visits via Propz.`
        : "Clear documentation and expert-guided site visits with Propz Realty.",
    },
  ];
}

const ICONS: LucideIcon[] = [
  Users,
  Building2,
  MapPin,
  TrendingUp,
  Sparkles,
  ShieldCheck,
];

export default function ProjectWhyChoose({
  project,
  title,
  lead,
  cards: cmsCards,
}: Props) {
  const name = getProjectPublicName(project);
  const autoCards = buildWhyCards(project);
  const cards: WhyCard[] =
    cmsCards && cmsCards.length
      ? cmsCards.map((c, i) => ({
          icon: ICONS[i % ICONS.length],
          title: c.title,
          body: c.body,
        }))
      : autoCards;

  const heading =
    String(title || "").trim() || `Why buyers choose ${name}`;
  const sub =
    String(lead || "").trim() ||
    "Connectivity, builder trust, lifestyle and long-term demand — in one view.";

  return (
    <section id="why-choose" className={LANDING_SECTION}>
      <div className={LANDING_INNER}>
        <ProjectLandingSectionHead
          align="center"
          title={heading}
          lead={sub}
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="rounded-xl border border-[#e5dbd0] bg-card p-4 sm:p-5"
              >
                <Icon className="h-5 w-5 text-primary" aria-hidden />
                <h3 className="mt-3 font-display text-base font-semibold text-foreground">
                  {card.title}
                </h3>
                <p className="mt-1.5 font-body text-sm leading-relaxed text-muted-foreground">
                  {card.body}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
