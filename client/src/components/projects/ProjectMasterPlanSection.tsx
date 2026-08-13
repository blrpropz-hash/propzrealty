import { Download } from "lucide-react";
import type { ProjectMasterPlan } from "@/cms/types";
import { isMasterPlanVisible } from "@/cms/types";
import { processImageSrc } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";

type Props = {
  masterPlan?: ProjectMasterPlan | null;
  title?: string;
  body?: string;
  className?: string;
  /**
   * When true, render inside the Floor Plans section (no outer section / duplicate H2).
   * Default for project pages — floor plans + master plan are one block.
   */
  embedded?: boolean;
};

/**
 * Master plan media — normally embedded under Floor Plans & Pricing (one section).
 * Never shows blur/placeholders for missing images; returns null when empty.
 */
export default function ProjectMasterPlanSection({
  masterPlan,
  title,
  body,
  className,
  embedded = true,
}: Props) {
  if (!isMasterPlanVisible(masterPlan)) return null;

  const mp = masterPlan!;
  const heading = String(title || mp.title || "Master plan").trim() || "Master plan";
  const description = String(body || mp.description || "").trim();
  const images = [...(mp.images || [])].sort(
    (a, b) => (Number(a.order) || 0) - (Number(b.order) || 0),
  );
  const pdfUrl = String(mp.pdfUrl || "").trim();

  const media = (
    <>
      {images.length ? (
        <div
          className={cn(
            "grid gap-4",
            images.length === 1 ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2",
          )}
        >
          {images.map((img, index) => {
            const src = processImageSrc(img.url) || img.url;
            if (!src) return null;
            return (
              <figure
                key={`${img.url}-${index}`}
                className="overflow-hidden rounded-xl border border-[#e5dbd0] bg-card"
              >
                <a href={src} target="_blank" rel="noopener noreferrer" className="block">
                  <img
                    src={src}
                    alt={img.alt || `${heading} ${index + 1}`}
                    className="h-auto w-full object-contain object-center"
                    loading="lazy"
                    decoding="async"
                  />
                </a>
              </figure>
            );
          })}
        </div>
      ) : null}

      {pdfUrl ? (
        <a
          href={pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Download className="h-4 w-4" aria-hidden />
          Download master plan PDF
        </a>
      ) : null}
    </>
  );

  if (embedded) {
    return (
      <div
        id="master-plan"
        className={cn("mt-10 border-t border-[#e8dfd4] pt-8", className)}
        aria-labelledby="master-plan-heading"
      >
        <h3
          id="master-plan-heading"
          className="font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl"
        >
          {heading}
        </h3>
        {description ? (
          <p className="mt-2 max-w-3xl font-body text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
        <div className="mt-4">{media}</div>
      </div>
    );
  }

  return (
    <div id="master-plan" className={cn(className)} aria-labelledby="master-plan-heading">
      <h2
        id="master-plan-heading"
        className="font-display text-[clamp(1.45rem,3vw,2.1rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-foreground"
      >
        {heading}
      </h2>
      {description ? (
        <p className="mt-3 max-w-3xl font-body text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
      ) : null}
      <div className="mt-6">{media}</div>
    </div>
  );
}
