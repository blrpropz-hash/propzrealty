import type { Project } from "@/services/projectService";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import { LANDING_INNER } from "@/lib/projectLandingLayout";
import { Zap } from "lucide-react";

type Props = {
  project: Project;
  /** CMS override for the offer strip copy — replaces the auto "<status> offer on <name>" text. */
  offerTitle?: string;
};

/** Sticky urgency strip — countdown-style chips without inventing a deadline. */
export default function ProjectLandingOfferBar({ project, offerTitle }: Props) {
  const name = getProjectPublicName(project);
  const status = String(project.status || "Exclusive").trim();
  const customTitle = String(offerTitle || "").trim();

  return (
    <div className="sticky top-[52px] z-[60] border-b border-primary-foreground/10 bg-primary text-primary-foreground md:top-[60px]">
      <div
        className={`${LANDING_INNER} flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-center font-body text-[11px] sm:gap-x-4 sm:text-xs`}
      >
        <span className="inline-flex items-center gap-1.5 font-medium text-primary-foreground/85">
          <Zap className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden />
          {customTitle ? (
            <span>{customTitle}</span>
          ) : (
            <span>
              <b className="font-bold text-amber-300">{status}</b> offer on {name}
            </span>
          )}
        </span>
        <span
          className="hidden items-center gap-1.5 sm:inline-flex"
          aria-hidden
        >
          <span className="rounded-md bg-primary-foreground/15 px-2 py-0.5 font-bold tabular-nums">
            Now
            <small className="ml-1 text-[9px] font-semibold uppercase opacity-70">
              Live
            </small>
          </span>
        </span>
      </div>
    </div>
  );
}
