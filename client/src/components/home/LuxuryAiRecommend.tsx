import { Sparkles } from "lucide-react";
import { LuxuryGlassCard, LuxurySection } from "@/components/home/LuxurySection";

type Props = { onOpenAi: () => void };

export default function LuxuryAiRecommend({ onOpenAi }: Props) {
  return (
    <LuxurySection>
      <LuxuryGlassCard className="overflow-hidden">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
          <div className="p-8 md:p-12">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-luxury-accent">AI Recommendation</p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-luxury-heading md:text-4xl">
              Tell us your lifestyle. We&apos;ll curate the match.
            </h2>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-luxury-body">
              Share budget, BHK, commute, and investment goals — our advisory intelligence surfaces projects aligned to your brief.
            </p>
            <button
              type="button"
              onClick={onOpenAi}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-luxury-primary px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-luxury-primary-hover"
            >
              <Sparkles className="h-4 w-4" />
              Start AI Property Search
            </button>
          </div>
          <div className="min-h-[240px] bg-gradient-to-br from-luxury-heading via-[#3d2520] to-luxury-primary p-8 text-white md:p-12">
            <p className="text-sm uppercase tracking-[0.2em] text-luxury-accent">Sample brief</p>
            <p className="mt-4 font-display text-2xl leading-snug">&ldquo;3 BHK under ₹2 Cr near Whitefield with possession before 2028&rdquo;</p>
          </div>
        </div>
      </LuxuryGlassCard>
    </LuxurySection>
  );
}
