import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { useNonEmptySeoListingGroups } from "@/hooks/useNonEmptySeoListingGroups";
import { cn } from "@/lib/utils";
import { sectionCopy, type HomeSectionConfig } from "@/lib/homepageBuilder";

type FooterLocationDirectoryProps = {
  className?: string;
  section?: HomeSectionConfig;
};

/**
 * Homepage-only horizontal scroll of locality columns (non-empty categories only).
 */
export function FooterLocationDirectory({ className, section }: FooterLocationDirectoryProps) {
  const { groups: columns, loading } = useNonEmptySeoListingGroups();
  const copy = sectionCopy(section, "footer-directory");
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(280, el.clientWidth * 0.7), behavior: "smooth" });
  };

  if (loading || !columns.length) return null;

  return (
    <section
      className={cn("relative border-t border-luxury-border bg-luxury-bg text-luxury-body", className)}
      aria-label="Browse homes by location"
      style={
        copy.backgroundImageUrl
          ? {
              backgroundImage: `linear-gradient(rgba(250,247,242,0.9), rgba(250,247,242,0.94)), url(${copy.backgroundImageUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      <div className="mx-auto w-full px-[15px] py-3 md:py-[15px]">
        <div className="mb-2 flex items-end justify-between gap-3 md:mb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-luxury-accent">
              {copy.eyebrow}
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold text-luxury-heading md:text-2xl">
              {copy.title}
            </h2>
            {copy.subtitle || copy.description ? (
              <p className="mt-1 hidden max-w-xl text-sm text-luxury-body md:block">
                {copy.description || copy.subtitle}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              aria-label="Previous localities"
              onClick={() => scrollBy(-1)}
              className="rounded-full border border-luxury-border bg-white p-2 text-luxury-heading shadow-sm transition hover:border-luxury-primary/40 hover:text-luxury-primary"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next localities"
              onClick={() => scrollBy(1)}
              className="rounded-full border border-luxury-border bg-white p-2 text-luxury-heading shadow-sm transition hover:border-luxury-primary/40 hover:text-luxury-primary"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] md:gap-4 md:pb-2 [&::-webkit-scrollbar]:hidden"
        >
          {columns.map((col) => (
            <div
              key={col.area}
              className="w-[168px] shrink-0 snap-start rounded-2xl border border-luxury-border bg-white p-3 shadow-luxury-soft sm:w-[220px] sm:p-3.5"
            >
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-luxury-primary sm:mb-2 sm:text-xs">
                {col.area}
              </p>
              <ul className="max-h-[140px] space-y-1 overflow-y-auto pr-1 md:max-h-[240px]">
                {col.links.map((link) => (
                  <li key={link.slug}>
                    <Link
                      to={`/${link.slug}`}
                      className="block text-[12px] leading-snug text-luxury-body transition-colors hover:text-luxury-primary sm:text-[13px]"
                    >
                      {link.h1}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
