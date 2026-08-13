import { LuxuryHeading, LuxuryGlassCard, LuxurySection } from "@/components/home/LuxurySection";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";

const STEPS = [
  {
    step: "01",
    title: "Discover",
    copy: "Explore verified Bangalore projects, locations, pricing, and developers.",
  },
  {
    step: "02",
    title: "Connect",
    copy: "Talk to a Propz Realty Property Advisor who understands your family's exact requirements.",
  },
  {
    step: "03",
    title: "Personal Match",
    copy: "Receive a secure, personalized property recommendation page curated specifically for your budget, office locations, schools, lifestyle, and future plans.",
  },
  {
    step: "04",
    title: "Visit & Decide",
    copy: "Schedule guided site visits only for your shortlisted properties and make an informed purchase decision with expert assistance.",
  },
];

type Props = { section?: HomeSectionConfig };

export default function LuxuryJourney({ section }: Props = {}) {
  const copy = sectionCopy(section, "journey");

  return (
    <LuxurySection alt backgroundImageUrl={copy.backgroundImageUrl || undefined}>
      <LuxuryHeading
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.description ? `${copy.subtitle} ${copy.description}`.trim() : copy.subtitle}
      />
      <div className="grid gap-px overflow-hidden border-y border-luxury-border bg-luxury-border md:grid-cols-4 md:gap-4 md:overflow-visible md:border-0 md:bg-transparent">
        {STEPS.map((item, index) => (
          <LuxuryGlassCard
            key={item.step}
            className="relative rounded-none border-0 p-4 md:rounded-[22px] md:border md:p-6"
          >
            {index < STEPS.length - 1 ? (
              <span className="absolute right-0 top-1/2 hidden h-px w-8 translate-x-full bg-luxury-border md:block" />
            ) : null}
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-luxury-accent">{item.step}</p>
            <h3 className="mt-2 font-display text-lg font-semibold text-luxury-heading md:mt-3 md:text-xl">{item.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-luxury-body md:mt-2">{item.copy}</p>
          </LuxuryGlassCard>
        ))}
      </div>
    </LuxurySection>
  );
}
