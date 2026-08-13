import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useInViewOnce } from "@/hooks/useLuxuryMotion";

type LuxurySectionProps = {
  children: ReactNode;
  className?: string;
  alt?: boolean;
  id?: string;
  /** Optional Media Library background (cover, soft wash). */
  backgroundImageUrl?: string;
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
};

export function LuxurySection({ children, className, alt: _alt = false, id, backgroundImageUrl }: LuxurySectionProps) {
  const { ref, inView } = useInViewOnce({ threshold: 0.12 });
  const bg = backgroundImageUrl?.trim();

  return (
    <motion.section
      id={id}
      ref={ref as React.RefObject<HTMLElement>}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      variants={fadeUp}
      className={cn("relative bg-luxury-bg py-[15px]", className)}
      style={
        bg
          ? {
              backgroundImage: `linear-gradient(rgba(250,247,242,0.88), rgba(250,247,242,0.92)), url(${bg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      <div className="relative mx-auto w-full px-[15px]">{children}</div>
    </motion.section>
  );
}

type LuxuryHeadingProps = {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  align?: "left" | "center";
  className?: string;
  subtitleClassName?: string;
};

export function LuxuryHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  className,
  subtitleClassName,
}: LuxuryHeadingProps) {
  return (
    <div className={cn("mb-4", align === "center" && "mx-auto max-w-3xl text-center", className)}>
      {eyebrow ? (
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-luxury-accent md:text-sm">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="font-display text-2xl font-semibold leading-tight text-luxury-heading md:text-3xl lg:text-4xl">
        {title}
      </h2>
      {subtitle ? (
        <p
          className={cn(
            "mt-2 max-w-3xl text-sm leading-relaxed text-luxury-body md:text-base",
            align === "center" && "mx-auto",
            subtitleClassName,
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

export function LuxuryGlassCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-[22px] border border-luxury-border/80 bg-white/75 shadow-luxury-soft backdrop-blur-xl",
        className,
      )}
    >
      {children}
    </div>
  );
}
