import { LuxuryHeading, LuxuryGlassCard, LuxurySection } from "@/components/home/LuxurySection";
import { DEFAULT_HOME_FAQS, normalizeFaqInputs } from "@/lib/projectFaqs";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";

type Props = { section?: HomeSectionConfig };

export default function LuxuryFaq({ section }: Props = {}) {
  const { settings } = useSiteSettings();
  const faqs = normalizeFaqInputs(settings?.homeFaqs);
  const entries = (faqs.length ? faqs : DEFAULT_HOME_FAQS).slice(0, 10);
  const copy = sectionCopy(section, "faq");

  return (
    <LuxurySection backgroundImageUrl={copy.backgroundImageUrl || undefined}>
      <LuxuryHeading
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.description ? `${copy.subtitle} ${copy.description}`.trim() : copy.subtitle}
        align="center"
      />
      <div className="grid grid-cols-1 gap-0 md:grid-cols-2 md:gap-4">
        {entries.map((faq, index) => (
          <LuxuryGlassCard
            key={faq.question}
            className="overflow-hidden rounded-none border-x-0 border-y border-luxury-border md:rounded-[22px] md:border"
          >
            <details className="group" open={index === 0}>
              <summary className="cursor-pointer list-none px-4 py-4 font-display text-base font-semibold text-luxury-heading marker:content-none md:px-5 md:py-5 md:text-[1.05rem]">
                {faq.question}
              </summary>
              <div className="border-t border-luxury-border px-4 pb-4 pt-2 text-sm leading-relaxed text-luxury-body md:px-5 md:pb-5">
                {faq.answer}
              </div>
            </details>
          </LuxuryGlassCard>
        ))}
      </div>
    </LuxurySection>
  );
}
