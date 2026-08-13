import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import {
  isLodhaDeveloper,
  resolveDeveloperCoverImage,
} from "@/lib/developerDirectory";
import { processImageSrc } from "@/lib/imageUtils";
import { toHeadingTitleCase } from "@/lib/displayText";
import { FormattedTextBlock, FormattedTextPreview, renderFormattedInline } from "@/lib/formattedText";
import {
  LANDING_INNER,
  LANDING_SECTION,
} from "@/lib/projectLandingLayout";
import { cn } from "@/lib/utils";

type ProjectDeveloperSectionProps = {
  developerName: string;
  developerSlug: string;
  projectCount: number;
  areas: string[];
  coverImage?: string;
  panelClass?: string;
  scrollMtClass?: string;
  title?: string;
  lead?: string;
  body?: string;
  preserveTitleCase?: boolean;
  landingLayout?: boolean;
};

/** Publisher-style developer profile — media + restrained copy. */
export default function ProjectDeveloperSection({
  developerName,
  developerSlug,
  projectCount,
  areas,
  coverImage,
  panelClass,
  scrollMtClass,
  title,
  lead,
  body,
  preserveTitleCase = false,
  landingLayout = true,
}: ProjectDeveloperSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const brandCover = resolveDeveloperCoverImage(developerName, coverImage);
  const isPartnerLogo = isLodhaDeveloper(developerName);
  const areasLabel =
    areas.length > 0
      ? areas.length <= 4
        ? areas.join(" · ")
        : `${areas.slice(0, 3).join(" · ")} +${areas.length - 3} more`
      : null;

  const headingRaw = title?.trim() || `About ${developerName}`;
  const headingText = preserveTitleCase
    ? headingRaw
    : toHeadingTitleCase(headingRaw);
  const subheading =
    lead?.trim() ||
    `${developerName} has ${projectCount} active ${projectCount === 1 ? "listing" : "listings"} on Propz Realty${areasLabel ? ` across ${areasLabel}` : ""}.`;

  const bodyText = body?.trim() || "";
  const bodyLong = bodyText.length > 320;

  if (!landingLayout) {
    return (
      <section
        id="developer"
        aria-labelledby="developer-heading"
        className={scrollMtClass}
      >
        <div className={cn(panelClass, "w-full p-4 sm:p-5 md:p-6")}>
          <h2
            id="developer-heading"
            className="font-display text-xl font-semibold text-foreground"
          >
            {headingText}
          </h2>
          <p className="mt-1 font-body text-sm text-muted-foreground">
            {renderFormattedInline(subheading)}
          </p>
          {bodyText ? <FormattedTextBlock text={bodyText} /> : null}
          <Link
            to={`/developers/${developerSlug}`}
            className="mt-4 inline-flex items-center gap-1.5 font-body text-sm font-bold text-primary"
          >
            View all {developerName} projects
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      id="developer"
      aria-labelledby="developer-heading"
      className={cn(LANDING_SECTION, scrollMtClass)}
    >
      <div className={LANDING_INNER}>
        <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-10">
          <div
            className={cn(
              "relative min-h-[260px] overflow-hidden sm:min-h-[320px] lg:col-span-5 lg:min-h-[440px]",
              isPartnerLogo ? "bg-white" : "bg-[#e8dfd4]",
            )}
          >
            {brandCover ? (
              <img
                src={processImageSrc(brandCover)}
                alt={
                  isPartnerLogo
                    ? `${developerName} Preferred Partner`
                    : `${developerName} projects`
                }
                className={cn(
                  "absolute inset-0 h-full w-full",
                  isPartnerLogo
                    ? "object-contain object-center p-8 sm:p-10 lg:p-12"
                    : "object-cover object-center",
                )}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <Building2
                  className="h-14 w-14 text-primary/25"
                  aria-hidden
                />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <h2
              id="developer-heading"
              className="max-w-[20ch] font-display text-[clamp(1.55rem,2.8vw,2.15rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-foreground"
            >
              {headingText}
            </h2>

            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-y border-[#e8dfd4] py-3 font-body text-sm text-muted-foreground">
              <span>
                <strong className="font-semibold text-foreground">
                  {projectCount}
                </strong>{" "}
                {projectCount === 1 ? "project" : "projects"} on Propz
              </span>
              {areas.length > 0 ? (
                <span>
                  <strong className="font-semibold text-foreground">
                    {areas.length}
                  </strong>{" "}
                  {areas.length === 1 ? "area" : "areas"}
                </span>
              ) : null}
            </div>

            <p className="mt-4 max-w-xl font-body text-[0.95rem] leading-[1.55] text-muted-foreground">
              {renderFormattedInline(subheading)}
            </p>

            {bodyText ? (
              <div className="mt-3 max-w-xl">
                {expanded || !bodyLong ? (
                  <FormattedTextBlock
                    text={bodyText}
                    className="!max-w-none !space-y-3"
                    paragraphClassName="font-body text-[0.95rem] leading-[1.55] text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground"
                  />
                ) : (
                  <FormattedTextPreview
                    text={bodyText}
                    lines={3}
                    className="font-body text-[0.95rem] leading-[1.55] text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground"
                  />
                )}
                {bodyLong ? (
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="mt-2 inline-flex items-center gap-1 font-body text-sm font-semibold text-primary"
                  >
                    {expanded ? (
                      <>
                        Show less <ChevronUp className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        Read more <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </button>
                ) : null}
              </div>
            ) : null}

            <Link
              to={`/developers/${developerSlug}`}
              className="mt-6 inline-flex w-fit items-center gap-2 border-b border-primary pb-0.5 font-body text-sm font-semibold text-primary transition hover:gap-2.5"
            >
              View all {developerName} projects
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
