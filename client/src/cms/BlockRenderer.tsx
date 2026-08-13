import type { ReactNode, ElementType } from "react";
import { FormattedTextBlock } from "@/lib/formattedText";
import type { ContentBlock } from "@/cms/types";
import { dedupeBlockEyebrow } from "@/cms/types";
import { cn } from "@/lib/utils";
import { processImageSrc } from "@/lib/imageUtils";

type Props = {
  blocks: ContentBlock[];
  className?: string;
  /** When true, skip project-only blocks that need a Project context. */
  genericOnly?: boolean;
};

const PROJECT_ONLY = new Set([
  "hero",
  "offerBar",
  "navTabs",
  "highlights",
  "floorPlans",
  "masterPlan",
  "about",
  "whyChoose",
  "amenities",
  "location",
  "developer",
  "expertOpinion",
  "similarProjects",
]);

function HeadingTag({
  level,
  className,
  children,
}: {
  level?: string;
  className?: string;
  children: ReactNode;
}) {
  const allowed = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "p"]);
  const Tag = (allowed.has(String(level)) ? level : "h2") as ElementType;
  return <Tag className={className}>{children}</Tag>;
}

function GenericBlock({ block }: { block: ContentBlock }) {
  const b = dedupeBlockEyebrow(block);
  const align = b.style?.align || "left";
  const alignClass =
    align === "center" ? "text-center mx-auto" : align === "right" ? "text-right ml-auto" : "";

  if (b.type === "spacer") {
    const mt = Number(b.style?.spacing?.mt ?? 4);
    return <div style={{ height: `${mt * 0.25}rem` }} aria-hidden />;
  }
  if (b.type === "divider") {
    return <hr className="my-8 border-border" />;
  }
  if (b.type === "image") {
    const url = String((b.props as { url?: string })?.url || "").trim();
    if (!url) return null;
    return (
      <figure className={cn("my-8 max-w-4xl", alignClass)}>
        <img
          src={processImageSrc(url)}
          alt={String((b.props as { alt?: string })?.alt || b.title || "")}
          className="w-full rounded-xl object-cover"
          loading="lazy"
        />
        {b.title ? (
          <figcaption className="mt-2 font-body text-sm text-muted-foreground">{b.title}</figcaption>
        ) : null}
      </figure>
    );
  }
  if (b.type === "cta") {
    const href = String((b.props as { href?: string })?.href || "").trim();
    const label = b.title || "Learn more";
    if (!href) return null;
    return (
      <div className={cn("my-8", alignClass)}>
        <a
          href={href}
          className="inline-flex rounded-full bg-primary px-6 py-3 font-body text-sm font-semibold text-primary-foreground"
        >
          {label}
        </a>
      </div>
    );
  }
  if (b.type === "customHtml" || (b.bodyFormat === "html" && b.body)) {
    return (
      <div
        className={cn("prose prose-neutral my-6 max-w-3xl dark:prose-invert", alignClass)}
        dangerouslySetInnerHTML={{ __html: String(b.body || "") }}
      />
    );
  }
  if (b.type === "heading" || b.type === "richText" || b.title || b.body) {
    return (
      <section className={cn("my-8 max-w-3xl", alignClass)}>
        {b.eyebrow ? (
          <p className="mb-2 font-body text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">
            {b.eyebrow}
          </p>
        ) : null}
        {b.title ? (
          <HeadingTag
            level={b.headingLevel}
            className="font-display text-[clamp(1.35rem,2.6vw,2rem)] font-semibold tracking-tight text-foreground"
          >
            {b.title}
          </HeadingTag>
        ) : null}
        {b.subtitle ? (
          <p className="mt-2 font-body text-muted-foreground">{b.subtitle}</p>
        ) : null}
        {b.body ? (
          <FormattedTextBlock
            text={b.body}
            className="mt-4 !max-w-none"
            paragraphClassName="font-body text-[0.95rem] leading-[1.65] text-foreground/90"
          />
        ) : null}
      </section>
    );
  }
  return null;
}

/**
 * Renders generic CMS blocks (pages, blogs, marketing).
 * Project-specific blocks are skipped unless genericOnly is false and a custom render map is used.
 */
export default function BlockRenderer({ blocks, className, genericOnly = true }: Props) {
  const list = (blocks || []).filter((b) => b && b.enabled !== false);
  return (
    <div className={cn("cms-block-renderer", className)}>
      {list.map((block) => {
        if (genericOnly && PROJECT_ONLY.has(block.type)) return null;
        return <GenericBlock key={block.id} block={block} />;
      })}
    </div>
  );
}
