import type { Project } from "@/services/projectService";
import {
  buildExpertOpinion,
  EXPERT_NAME,
  EXPERT_TITLE,
} from "@/lib/projectExpertOpinion";
import { toHeadingTitleCase } from "@/lib/displayText";
import { FormattedTextBlock, renderFormattedInline } from "@/lib/formattedText";
import {
  LANDING_INNER,
  LANDING_SECTION,
} from "@/lib/projectLandingLayout";
import { cn } from "@/lib/utils";

type ProjectExpertOpinionProps = {
  project: Project;
  title?: string;
  lead?: string;
  body?: string;
  preserveTitleCase?: boolean;
  panelClass?: string;
  scrollMtClass?: string;
  landingLayout?: boolean;
};

/** Compact trust panel — clear opinion + author, no heavy chrome. */
export default function ProjectExpertOpinion({
  project,
  title,
  lead,
  body,
  preserveTitleCase = false,
  panelClass,
  scrollMtClass,
  landingLayout = true,
}: ProjectExpertOpinionProps) {
  const customBody = body?.trim();
  const headingRaw = title?.trim() || "Expert opinion";
  const heading = preserveTitleCase
    ? headingRaw
    : toHeadingTitleCase(headingRaw);
  const subheading =
    lead?.trim() ||
    "What our team recommends before you shortlist or book a visit.";

  if (!landingLayout) {
    return (
      <section
        id="expert-opinion"
        aria-labelledby="expert-opinion-heading"
        className={scrollMtClass}
      >
        <div className={cn(panelClass, "p-4 sm:p-5 md:p-6")}>
          <h2
            id="expert-opinion-heading"
            className="font-display text-xl font-semibold"
          >
            {heading}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {renderFormattedInline(subheading)}
          </p>
          {customBody ? (
            <FormattedTextBlock text={customBody} />
          ) : (
            <p className="mt-4 text-sm leading-relaxed">
              {buildExpertOpinion(project)}
            </p>
          )}
          <footer className="mt-4 border-t pt-4">
            <p className="font-display font-bold">{EXPERT_NAME}</p>
            <p className="text-sm text-muted-foreground">{EXPERT_TITLE}</p>
          </footer>
        </div>
      </section>
    );
  }

  return (
    <section
      id="expert-opinion"
      aria-labelledby="expert-opinion-heading"
      className={cn(LANDING_SECTION, scrollMtClass)}
    >
      <div className={LANDING_INNER}>
        <div className="overflow-hidden rounded-2xl border border-[#e5dbd0] bg-card">
          <div className="grid lg:grid-cols-[1fr_220px]">
            <div className="p-5 sm:p-6 lg:p-7">
              <h2
                id="expert-opinion-heading"
                className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
              >
                {heading}
              </h2>
              <p className="mt-1.5 max-w-2xl font-body text-sm text-muted-foreground">
                {renderFormattedInline(subheading)}
              </p>

              <div className="mt-4 border-l-[3px] border-primary/40 pl-4">
                {customBody ? (
                  <FormattedTextBlock
                    text={customBody}
                    className="!max-w-none !space-y-3"
                    paragraphClassName="font-body text-[0.95rem] leading-[1.6] text-foreground/90 [&_strong]:font-semibold [&_strong]:text-primary"
                  />
                ) : (
                  <p className="font-body text-[0.95rem] leading-[1.6] text-foreground/90">
                    {buildExpertOpinion(project)}
                  </p>
                )}
              </div>
            </div>

            <aside className="flex items-center gap-3 border-t border-[#ece4dd] bg-background px-5 py-5 lg:flex-col lg:items-start lg:justify-center lg:border-l lg:border-t-0 lg:px-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-semibold text-primary-foreground">
                {EXPERT_NAME.trim().charAt(0) || "S"}
              </span>
              <div>
                <p className="font-display text-base font-semibold text-foreground">
                  {EXPERT_NAME}
                </p>
                <p className="mt-0.5 font-body text-xs text-muted-foreground">
                  {EXPERT_TITLE}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
