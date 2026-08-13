import { ShieldCheck, Sparkles, Users, MapPinned } from "lucide-react";
import { LuxuryHeading, LuxuryGlassCard, LuxurySection } from "@/components/home/LuxurySection";

const REASONS = [
  { icon: ShieldCheck, title: "Verified developer access", copy: "Direct listings with RERA context and transparent project intelligence." },
  { icon: Users, title: "Private advisory", copy: "Property Advisors understand your family's needs and guide every step with discretion." },
  { icon: MapPinned, title: "Guided site visits", copy: "Visit only your shortlisted homes — coordinated by Propz after a personal match." },
  { icon: Sparkles, title: "Personalized matches", copy: "A secure recommendation page curated for your budget, commute, schools, and lifestyle." },
];

export default function LuxuryWhyPropz() {
  return (
    <LuxurySection>
      <LuxuryHeading
        eyebrow="Why Propz Realty"
        title="A luxury advisory experience"
        subtitle="Built for buyers who expect discretion, clarity, and curated access — not endless listings."
      />
      <div className="grid gap-5 md:grid-cols-2">
        {REASONS.map(({ icon: Icon, title, copy }) => (
          <LuxuryGlassCard key={title} className="p-6 md:p-8">
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-luxury-primary/8">
              <Icon className="h-5 w-5 text-luxury-primary" />
            </div>
            <h3 className="font-display text-xl font-semibold text-luxury-heading">{title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-luxury-body md:text-base">{copy}</p>
          </LuxuryGlassCard>
        ))}
      </div>
    </LuxurySection>
  );
}
