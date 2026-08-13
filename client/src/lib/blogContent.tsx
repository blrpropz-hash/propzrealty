import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { renderFormattedInline } from "@/lib/formattedText";
import { isSafeExternalHref } from "@/lib/safeHref";
import { processImageSrc } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";

const LINK_CLASS =
  "font-semibold text-primary underline underline-offset-2 decoration-primary/35 hover:text-primary/85";

function BlogLink({ href, children }: { href: string; children: string }) {
  const trimmed = href.trim();
  if (trimmed.startsWith("/")) {
    return (
      <Link to={trimmed} className={LINK_CLASS}>
        {children}
      </Link>
    );
  }
  if (isSafeExternalHref(trimmed)) {
    return (
      <a href={trimmed} className={LINK_CLASS} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return <span>{children}</span>;
}

function renderInlineWithLinks(text: string): ReactNode[] {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      return (
        <BlogLink key={i} href={link[2]}>
          {link[1]}
        </BlogLink>
      );
    }
    return <span key={i}>{renderFormattedInline(part)}</span>;
  });
}

function isListBlock(block: string): boolean {
  const lines = block
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.length > 0 && lines.every((l) => l.startsWith("- ") || /^\d+\.\s/.test(l));
}

function isOrderedListBlock(block: string): boolean {
  const lines = block
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.length > 0 && lines.every((l) => /^\d+\.\s/.test(l));
}

function parseImageBlock(block: string): { alt: string; src: string } | null {
  const match = block.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
  if (!match) return null;
  const src = processImageSrc(match[2].trim()) || match[2].trim();
  return { alt: match[1], src };
}

function parsePullQuote(block: string): string | null {
  const trimmed = block.trim();
  if (!trimmed.startsWith("> ")) return null;
  return trimmed.replace(/^>\s?/gm, "").trim();
}

function isVerdictHeading(title: string): boolean {
  return /verdict|opinion|bottom line/i.test(title);
}

export function BlogContent({ content, className }: { content: string; className?: string }) {
  const blocks = content.trim().split(/\n\s*\n/).filter(Boolean);
  let isFirstParagraph = true;

  return (
    <div className={cn("max-w-none", className)}>
      {blocks.map((block, index) => {
        const image = parseImageBlock(block);
        if (image) {
          return (
            <figure key={index} className="my-8 overflow-hidden rounded-2xl border border-border/50 bg-card shadow-card">
              <img
                src={image.src}
                alt={image.alt || ""}
                className="mx-auto h-auto max-h-[80vh] w-full object-contain bg-muted/20"
                loading="lazy"
                decoding="async"
              />
              {image.alt ? (
                <figcaption className="border-t border-border/40 bg-muted/30 px-4 py-3 text-xs font-medium leading-relaxed text-muted-foreground">
                  {image.alt}
                </figcaption>
              ) : null}
            </figure>
          );
        }

        const pullQuote = parsePullQuote(block);
        if (pullQuote) {
          return (
            <div
              key={index}
              className="my-8 rounded-2xl border border-primary/20 bg-[linear-gradient(135deg,hsl(var(--primary)/0.1),transparent_60%)] px-5 py-5 md:px-7 md:py-6"
            >
              <p className="font-display text-lg font-bold leading-snug text-foreground md:text-xl">
                {renderInlineWithLinks(pullQuote)}
              </p>
            </div>
          );
        }

        const heading = block.match(/^##\s+(.+)$/);
        if (heading) {
          const title = heading[1];
          const verdict = isVerdictHeading(title);
          return (
            <div key={index} className={cn("mt-10 first:mt-0", verdict && "scroll-mt-24")}>
              <h2
                className={cn(
                  "font-display font-bold text-foreground",
                  verdict ? "text-xl md:text-2xl" : "text-lg md:text-xl",
                )}
              >
                {title}
              </h2>
              <div
                className={cn("mt-2 h-0.5 rounded-full", verdict ? "w-16 bg-primary" : "w-10 bg-primary/70")}
              />
            </div>
          );
        }

        if (block.startsWith("---")) {
          return <hr key={index} className="my-10 border-border/50" />;
        }

        if (block.startsWith("*") && block.endsWith("*") && !block.startsWith("**")) {
          return (
            <p key={index} className="mt-8 text-xs leading-relaxed text-muted-foreground/90">
              {block.replace(/^\*|\*$/g, "")}
            </p>
          );
        }

        if (isListBlock(block)) {
          const ordered = isOrderedListBlock(block);
          const items = block
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .map((l) => l.replace(/^(-|\d+\.)\s+/, ""));
          const ListTag = ordered ? "ol" : "ul";
          return (
            <ListTag
              key={index}
              className={cn(
                "mt-4 space-y-3 pl-1",
                ordered ? "list-none" : "list-none",
              )}
            >
              {items.map((item, i) => (
                <li
                  key={i}
                  className="flex gap-3 text-[15px] leading-relaxed text-foreground/85 md:text-base"
                >
                  <span
                    className={cn(
                      "mt-2 shrink-0 font-bold text-primary",
                      ordered ? "text-xs tabular-nums" : "h-1.5 w-1.5 rounded-full bg-primary",
                    )}
                    aria-hidden
                  >
                    {ordered ? `${i + 1}.` : null}
                  </span>
                  <span>{renderInlineWithLinks(item)}</span>
                </li>
              ))}
            </ListTag>
          );
        }

        const lede = isFirstParagraph;
        isFirstParagraph = false;

        return (
          <p
            key={index}
            className={cn(
              "leading-[1.8] text-foreground/85",
              lede
                ? "mt-6 font-body text-[17px] md:text-lg md:leading-[1.75]"
                : "mt-4 font-body text-[15px] md:text-base",
            )}
          >
            {renderInlineWithLinks(block.replace(/\n/g, " "))}
          </p>
        );
      })}
    </div>
  );
}
