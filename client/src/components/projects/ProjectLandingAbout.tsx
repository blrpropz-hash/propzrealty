import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Project } from "@/services/projectService";
import { FormattedTextBlock } from "@/lib/formattedText";
import { processImageSrc } from "@/lib/imageUtils";
import {
  LANDING_INNER,
  LANDING_SECTION,
} from "@/lib/projectLandingLayout";

type Props = {
  project: Project;
  displayName: string;
  title?: string;
  lead?: string;
  body?: string;
  description?: string;
};

const COLLAPSED_PARAS = 2;

function pickAboutHeadline(
  title: string | undefined,
  displayName: string,
): string {
  const t = title?.trim();
  if (!t) return `About ${displayName}`;
  if (t.length <= 72 && !t.includes("|")) return t;
  return `About ${displayName}`;
}

function resolveAboutText(
  lead?: string,
  body?: string,
  description?: string,
): string {
  const b = body?.trim();
  if (b) return b;
  const d = description?.trim();
  if (d) return d;
  return lead?.trim() || "";
}

/**
 * Why-buy / about — premium 2-column: copy + fixed-aspect media (no stretch).
 */
export default function ProjectLandingAbout({
  project,
  displayName,
  title,
  lead,
  body,
  description,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const headline = pickAboutHeadline(title, displayName);
  const aboutText = resolveAboutText(lead, body, description);

  const paragraphs = useMemo(
    () =>
      aboutText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [aboutText],
  );
  const hasMore = paragraphs.length > COLLAPSED_PARAS;
  const visibleText =
    expanded || !hasMore
      ? aboutText
      : paragraphs.slice(0, COLLAPSED_PARAS).join("\n\n");

  const fallbackIntro = `Thoughtfully planned homes at ${displayName}${
    project.location ? ` on ${project.location}` : ""
  }.`;

  const media =
    processImageSrc(project.image) ||
    (project.gallery?.[0] ? processImageSrc(project.gallery[0]) : "");

  const pills = [
    { n: project.sizes || "—", l: "Configurations" },
    { n: project.status || "Live", l: "Status" },
    { n: project.possession || "On request", l: "Possession" },
  ];

  return (
    <section id="about" className={LANDING_SECTION}>
      <div className={LANDING_INNER}>
        <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
          <div className="min-w-0">
            <h2 className="font-display text-[clamp(1.45rem,3vw,2.1rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-foreground">
              {headline}
            </h2>

            <div className="mt-3">
              {visibleText ? (
                <FormattedTextBlock
                  text={visibleText}
                  className="!max-w-none !space-y-2.5"
                  paragraphClassName="font-body text-[0.95rem] leading-[1.55] text-muted-foreground [&_strong]:text-primary"
                />
              ) : (
                <p className="font-body text-[0.95rem] leading-[1.55] text-muted-foreground">
                  {fallbackIntro}
                </p>
              )}
              {hasMore ? (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-2.5 inline-flex items-center gap-1 font-body text-sm font-bold text-primary hover:underline"
                >
                  {expanded ? (
                    <>
                      Show less <ChevronUp className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Read full details <ChevronDown className="h-4 w-4" />
                    </>
                  )}
                </button>
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {pills.map((p) => (
                <div
                  key={p.l}
                  className="relative overflow-hidden rounded-xl border border-[#ece4dd] bg-card px-2 py-3 text-center shadow-[0_2px_8px_rgba(12,24,20,0.05)] sm:px-3 sm:py-3.5"
                >
                  <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#c79a3e] to-[#a87c25]" />
                  <div className="font-display text-[1.05rem] font-semibold leading-tight text-primary sm:text-[1.2rem]">
                    {p.n}
                  </div>
                  <div className="mt-1 font-body text-[0.7rem] text-muted-foreground sm:text-[0.76rem]">
                    {p.l}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {media ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#ece4dd] shadow-[0_12px_32px_rgba(12,24,20,0.10)]">
              <img
                src={media}
                alt={`${displayName} — exterior`}
                className="aspect-[4/3] w-full object-cover object-center transition duration-500 hover:scale-[1.03]"
                loading="lazy"
                decoding="async"
                width={1100}
                height={825}
              />
              <span className="absolute inset-x-3 bottom-3 rounded-xl bg-black/65 px-4 py-2.5 text-center font-body text-sm font-semibold leading-snug text-white shadow-sm backdrop-blur-md sm:inset-x-4 sm:bottom-4 sm:text-[0.95rem]">
                {project.location || project.area || "Premium living"}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
