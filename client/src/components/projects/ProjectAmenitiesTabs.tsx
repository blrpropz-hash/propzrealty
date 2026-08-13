import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { AmenityIcon } from "@/lib/amenityIcons";
import { groupAmenitiesIntoTabs } from "@/lib/amenityCategories";
import { cn } from "@/lib/utils";
import { FormattedTextBlock, FormattedTextPreview } from "@/lib/formattedText";
import { toHeadingTitleCase } from "@/lib/displayText";
import ProjectLandingSectionHead from "@/components/projects/ProjectLandingSectionHead";
import { LANDING_INNER, LANDING_SECTION } from "@/lib/projectLandingLayout";

const INITIAL_VISIBLE = 6;

type Props = {
  amenities: string[];
  title?: string;
  lead?: string;
  body?: string;
  preserveTitleCase?: boolean;
};

export default function ProjectAmenitiesTabs({
  amenities,
  title = "A world of wonder for every age",
  lead,
  body,
  preserveTitleCase = false,
}: Props) {
  const tabs = useMemo(() => groupAmenitiesIntoTabs(amenities), [amenities]);
  const [activeId, setActiveId] = useState("all");
  const [bodyOpen, setBodyOpen] = useState(false);
  const [amenitiesExpanded, setAmenitiesExpanded] = useState(false);
  const displayTitle = preserveTitleCase ? title : toHeadingTitleCase(title);

  useEffect(() => {
    setActiveId(tabs[0]?.id ?? "all");
  }, [tabs]);

  useEffect(() => {
    setAmenitiesExpanded(false);
  }, [activeId]);

  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const activeItems = active?.items || [];
  const hasMoreAmenities = activeItems.length > INITIAL_VISIBLE;
  const visibleItems = amenitiesExpanded
    ? activeItems
    : activeItems.slice(0, INITIAL_VISIBLE);
  const defaultLead =
    amenities.length > 0
      ? `${amenities.length}+ amenities for active families and everyday living.`
      : "Amenities will be listed soon.";
  const bodyText = body?.trim() || "";
  const bodyLong = bodyText.length > 160;

  return (
    <section id="amenities" className={LANDING_SECTION}>
      <div className={LANDING_INNER}>
        <ProjectLandingSectionHead
          align="center"
          title={displayTitle}
          lead={lead?.trim() || defaultLead}
        />

        {bodyText ? (
          <div className="mb-3.5 w-full text-center">
            {bodyOpen || !bodyLong ? (
              <FormattedTextBlock
                text={bodyText}
                className="!max-w-none !space-y-2"
                paragraphClassName="font-body text-sm leading-relaxed text-muted-foreground"
              />
            ) : (
              <FormattedTextPreview
                text={bodyText}
                className="font-body text-sm leading-relaxed text-muted-foreground"
              />
            )}
            {bodyLong ? (
              <button
                type="button"
                onClick={() => setBodyOpen((v) => !v)}
                className="mt-1.5 inline-flex items-center gap-1 font-body text-xs font-bold text-primary"
              >
                {bodyOpen ? (
                  <>
                    Show less <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Read more <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            ) : null}
          </div>
        ) : null}

        {!tabs.length ? (
          <p className="text-center font-body text-sm text-muted-foreground">
            Amenities for this project will be added soon.
          </p>
        ) : (
          <>
            <div
              className="mb-4 flex justify-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              role="tablist"
              aria-label="Amenity categories"
            >
              <div className="flex w-max min-w-full flex-nowrap justify-center gap-2 px-1 sm:flex-wrap">
                {tabs.map((tab) => {
                  const on = tab.id === active?.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => setActiveId(tab.id)}
                      className={cn(
                        "shrink-0 whitespace-nowrap rounded-full border-[1.5px] px-4 py-2 font-body text-sm font-bold transition",
                        on
                          ? "border-primary bg-primary text-primary-foreground shadow-[0_8px_18px_rgba(110,9,1,0.28)]"
                          : "border-[#ece4dd] bg-card text-muted-foreground hover:border-primary hover:text-primary",
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#ece4dd] bg-card p-3 shadow-[0_2px_10px_rgba(12,24,20,0.06)] sm:p-4 lg:p-5">
              <ul className="grid list-none grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {visibleItems.map((a, i) => (
                  <li
                    key={`${a}-${i}`}
                    className="flex flex-col items-center gap-2 rounded-xl border border-[#ece4dd] bg-[#f8f4ee] px-2.5 py-3.5 text-center transition hover:-translate-y-0.5 hover:border-primary hover:bg-card hover:shadow-[0_2px_8px_rgba(12,24,20,0.06)]"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7ebe3] text-primary">
                      <AmenityIcon label={a} className="h-5 w-5" />
                    </span>
                    <span className="font-body text-[0.84rem] font-bold leading-snug text-foreground">
                      {a}
                    </span>
                  </li>
                ))}
              </ul>
              {hasMoreAmenities ? (
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setAmenitiesExpanded((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-5 py-2 font-body text-sm font-bold text-primary transition hover:bg-primary/10"
                  >
                    {amenitiesExpanded ? (
                      <>
                        Show less <ChevronUp className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        View more{" "}
                        <span className="font-semibold text-primary/75">
                          ({activeItems.length - INITIAL_VISIBLE} more)
                        </span>
                        <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
