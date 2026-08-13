import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import type { NearbyCategory } from "@/lib/projectNearbyPlaces";
import { cn } from "@/lib/utils";
import { FormattedTextBlock, FormattedTextPreview, renderFormattedInline } from "@/lib/formattedText";
import { toHeadingTitleCase, normalizePublicHeading } from "@/lib/displayText";
import { stripProjectMarketingTail } from "@/lib/projectDetailSections";
import {
  LANDING_INNER,
  LANDING_SECTION,
} from "@/lib/projectLandingLayout";

type Props = {
  projectName: string;
  mapQuery: string;
  /** Prefer exact Maps URL (short link / place page) for “Open in Google Maps”. */
  mapsHref?: string;
  categories: NearbyCategory[];
  title?: string;
  lead?: string;
  body?: string;
  preserveTitleCase?: boolean;
};

/**
 * Location as a neighbourhood story — map is the artifact,
 * places are a quiet index. Text stays readable (~65ch).
 */
export default function ProjectLocationTabs({
  projectName,
  mapQuery,
  mapsHref,
  categories,
  title = "Everything your family needs, minutes away",
  lead,
  body,
  preserveTitleCase = false,
}: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [bodyOpen, setBodyOpen] = useState(false);
  const cleanedTitle = normalizePublicHeading(
    stripProjectMarketingTail(title?.trim() || ""),
  );
  const displayTitle = preserveTitleCase
    ? cleanedTitle || "Location and neighbourhood"
    : toHeadingTitleCase(cleanedTitle || "Location and neighbourhood");

  useEffect(() => {
    setActiveIndex(0);
  }, [categories]);

  const current = categories[activeIndex] || categories[0];
  const bodyText = body?.trim() || "";
  const bodyLong = bodyText.length > 280;

  return (
    <section id="location" className={LANDING_SECTION}>
      <div className={LANDING_INNER}>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10 lg:items-start">
          {/* Copy column */}
          <div className="lg:col-span-5">
            <h2 className="font-display text-[clamp(1.65rem,3.2vw,2.35rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-foreground">
              {displayTitle}
            </h2>
            {lead?.trim() ? (
              <p className="mt-3 max-w-[36ch] font-body text-[0.95rem] leading-[1.5] text-muted-foreground">
                {renderFormattedInline(lead.trim())}
              </p>
            ) : (
              <p className="mt-3 max-w-[36ch] font-body text-[0.95rem] leading-[1.5] text-muted-foreground">
                Schools, hospitals, tech parks and retail — near {projectName}.
              </p>
            )}

            {bodyText ? (
              <div className="mt-5 max-w-[42rem] border-t border-[#e8dfd4] pt-5">
                {bodyOpen || !bodyLong ? (
                  <FormattedTextBlock
                    text={bodyText}
                    className="!max-w-none !space-y-3"
                    paragraphClassName="font-body text-[0.92rem] leading-[1.6] text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground"
                  />
                ) : (
                  <FormattedTextPreview
                    text={bodyText}
                    lines={3}
                    className="font-body text-[0.92rem] leading-[1.6] text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground"
                  />
                )}
                {bodyLong ? (
                  <button
                    type="button"
                    onClick={() => setBodyOpen((v) => !v)}
                    className="mt-3 inline-flex items-center gap-1.5 font-body text-sm font-semibold text-primary"
                  >
                    {bodyOpen ? (
                      <>
                        Show less <ChevronUp className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        Read the full neighbourhood story{" "}
                        <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </button>
                ) : null}
              </div>
            ) : null}

            {categories.length > 0 ? (
              <div className="mt-8">
                <div
                  className="flex flex-wrap gap-x-1 gap-y-1 border-b border-[#e8dfd4]"
                  role="tablist"
                  aria-label="Nearby categories"
                >
                  {categories.map((cat, i) => {
                    const active = i === activeIndex;
                    return (
                      <button
                        key={cat.label}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveIndex(i)}
                        className={cn(
                          "-mb-px border-b-2 px-3 py-2.5 font-body text-sm transition",
                          active
                            ? "border-primary font-semibold text-primary"
                            : "border-transparent text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                {current ? (
                  <ul className="mt-1 list-none">
                    {current.places.map((place, i) => (
                      <li
                        key={place}
                        className="flex items-baseline gap-3 border-b border-[#f0e8df] py-3 last:border-b-0"
                      >
                        <span className="w-5 shrink-0 font-body text-[11px] font-semibold tabular-nums tracking-wider text-primary/50">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="font-body text-[0.95rem] leading-snug text-foreground">
                          {place}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <a
                  href={
                    mapsHref ||
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 font-body text-sm font-semibold text-primary transition hover:gap-2.5"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>
            ) : null}
          </div>

          {/* Map artifact */}
          <div className="lg:col-span-7">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#e8dfd4] sm:aspect-[16/11] lg:aspect-auto lg:min-h-[560px]">
              <iframe
                title={`${projectName} location map`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                className="absolute inset-0 h-full w-full"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`}
              />
            </div>
            <p className="mt-3 font-body text-xs text-muted-foreground">
              Pin for {projectName} — verify exact approach roads on a site
              visit.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
