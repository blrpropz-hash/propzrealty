import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { LuxuryGlassCard } from "@/components/home/LuxurySection";

export default function LuxuryLifestyleBanner() {
  return (
    <section className="relative overflow-hidden bg-luxury-bg py-[15px]">
      <div className="relative mx-auto w-full px-[15px]">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <LuxuryGlassCard className="border-luxury-border bg-white p-8 shadow-luxury-soft md:p-12">
            <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-luxury-accent">Luxury Lifestyle</p>
                <h2 className="mt-3 font-display text-3xl font-semibold text-luxury-heading md:text-5xl">
                  Where architecture meets aspiration
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-luxury-body md:text-lg">
                  From skyline residences to villa communities — discover homes crafted for elevated living, backed by verified data and white-glove advisory.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link
                  to="/projects?type=villa"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-luxury-primary px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-luxury-primary-hover"
                >
                  Explore luxury homes <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/why-propz"
                  className="inline-flex items-center justify-center rounded-full border border-luxury-border bg-luxury-bg px-6 py-3.5 text-sm font-semibold text-luxury-heading transition hover:border-luxury-primary/35"
                >
                  Why Propz Realty
                </Link>
              </div>
            </div>
          </LuxuryGlassCard>
        </motion.div>
      </div>
    </section>
  );
}
