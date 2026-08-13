import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { renderFormattedInline } from "@/lib/formattedText";

type Props = {
  /** Optional category label — hidden when empty or when it duplicates title. */
  eyebrow?: string;
  title: string;
  lead?: string;
  action?: ReactNode;
  /** Reference floors/why/amenities heads are centered. */
  align?: "left" | "center";
  className?: string;
  /** Override heading element — default h2 for SEO hierarchy. */
  headingLevel?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
};

export default function ProjectLandingSectionHead({
  eyebrow,
  title,
  lead,
  action,
  align = "left",
  className,
  headingLevel = "h2",
}: Props) {
  const centered = align === "center";
  const eye = String(eyebrow || "").trim();
  const titleText = String(title || "").trim();
  const showEyebrow =
    Boolean(eye) && eye.toLowerCase() !== titleText.toLowerCase();

  const HeadingTag = headingLevel;

  return (
    <header
      className={cn(
        "mb-3.5 sm:mb-4",
        centered
          ? "w-full text-center"
          : "flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("min-w-0", !centered && "flex-1")}>
        {showEyebrow ? (
          <span
            className={cn(
              "mb-2 inline-flex items-center rounded-full bg-[#f7ebe3] px-3 py-1 font-body text-[11px] font-bold uppercase tracking-[0.14em] text-primary",
              centered && "mx-auto",
            )}
          >
            {eye}
          </span>
        ) : null}
        <HeadingTag className="font-display text-[clamp(1.45rem,3vw,2.1rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-foreground">
          {titleText}
        </HeadingTag>
        {lead?.trim() ? (
          <p className="mt-1.5 font-body text-[0.95rem] leading-relaxed text-muted-foreground">
            {renderFormattedInline(lead.trim())}
          </p>
        ) : null}
      </div>
      {action && !centered ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
