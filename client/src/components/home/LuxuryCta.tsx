import { Link } from "react-router-dom";
import { ArrowRight, PhoneCall } from "lucide-react";
import { LuxurySection } from "@/components/home/LuxurySection";

type Props = { onTalkExpert: () => void };

export default function LuxuryCta({ onTalkExpert }: Props) {
  return (
    <LuxurySection>
      <div className="overflow-hidden border-y border-luxury-border bg-white px-4 py-8 text-center md:rounded-[24px] md:border md:px-8 md:py-10 md:shadow-luxury-soft">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-luxury-accent">Premium Advisory</p>
        <h2 className="mt-3 font-display text-3xl font-semibold text-luxury-heading md:text-5xl">Ready to find your next home?</h2>
        <p className="mx-auto mt-4 max-w-2xl text-base text-luxury-body md:text-lg">
          Speak with a Propz advisor for a curated shortlist, guided visits, and verified developer access.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 rounded-full bg-luxury-primary px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-luxury-primary-hover"
          >
            Explore Projects <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={onTalkExpert}
            className="inline-flex items-center gap-2 rounded-full border border-luxury-border bg-luxury-bg px-8 py-3.5 text-sm font-semibold text-luxury-heading transition hover:border-luxury-primary/35"
          >
            <PhoneCall className="h-4 w-4" /> Talk To Expert
          </button>
        </div>
      </div>
    </LuxurySection>
  );
}
