import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { scrollToProjectSection } from "@/lib/inPageNav";
import { isSamePagePath, parseInternalHref, splitInternalPath } from "@/lib/internalLinks";
import { isSafeExternalHref } from "@/lib/safeHref";
import { SECTION_BODY_PARAGRAPH_CLASS, SECTION_BODY_WRAPPER_CLASS } from "@/lib/projectSectionTypography";

const INLINE_TOKEN =
  /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;

const LINK_CLASS =
  "font-medium text-primary underline underline-offset-2 decoration-primary/40 hover:text-primary/85";

function InPageSectionLink({ sectionId, children }: { sectionId: string; children: string }) {
  return (
    <a
      href={`#${sectionId}`}
      className={LINK_CLASS}
      onClick={(event) => {
        event.preventDefault();
        scrollToProjectSection(sectionId);
      }}
    >
      {children}
    </a>
  );
}

function FormattedLink({ href, children }: { href: string; children: string }) {
  const location = useLocation();
  const internal = parseInternalHref(href);

  if (internal?.kind === "hash") {
    return <InPageSectionLink sectionId={internal.sectionId}>{children}</InPageSectionLink>;
  }

  if (internal?.kind === "path") {
    const { pathname, hashId, search } = splitInternalPath(internal.to);
    const onSamePage = isSamePagePath(pathname, location.pathname);

    if (onSamePage) {
      if (hashId) {
        return <InPageSectionLink sectionId={hashId}>{children}</InPageSectionLink>;
      }
      return (
        <a
          href={`${location.pathname}${search}`}
          className={LINK_CLASS}
          onClick={(event) => {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          {children}
        </a>
      );
    }

    return (
      <Link to={`${pathname}${search}${hashId ? `#${hashId}` : ""}`} className={LINK_CLASS}>
        {children}
      </Link>
    );
  }

  const external = href.trim();
  if (!isSafeExternalHref(external)) {
    return <span className={LINK_CLASS}>{children}</span>;
  }

  return (
    <a href={external} className={LINK_CLASS} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** Collapse paragraph breaks to a single line for previews. */
export function flattenFormattedText(text: string): string {
  return String(text || "")
    .replace(/\n\s*\n/g, " ")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeDanglingMarkers(text: string): string {
  const boldCount = (text.match(/\*\*/g) || []).length;
  if (boldCount % 2 === 1) {
    return text.replace(/\*\*/g, "");
  }
  return text;
}

type FormattedTextPreviewProps = {
  text: string;
  className?: string;
  lines?: 2 | 3;
};

/** Truncated preview — parses **bold** / links, never shows raw markers. */
export function FormattedTextPreview({
  text,
  className,
  lines = 2,
}: FormattedTextPreviewProps) {
  const flat = sanitizeDanglingMarkers(flattenFormattedText(text));
  if (!flat) return null;
  return (
    <p
      className={cn(
        lines === 3 ? "line-clamp-3" : "line-clamp-2",
        className,
      )}
    >
      {renderFormattedInline(flat)}
    </p>
  );
}

/** Split inline `**bold**` and `[label](url)` markers into text + nodes. */
export function renderFormattedInline(text: string): ReactNode[] {
  if (!text) return [];
  const parts = text.split(INLINE_TOKEN);
  return parts.map((part, i) => {
    const bold = part.match(/^\*\*(.+)\*\*$/);
    if (bold) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {bold[1]}
        </strong>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      return (
        <FormattedLink key={i} href={link[2]}>
          {link[1]}
        </FormattedLink>
      );
    }
    return part;
  });
}

type FormattedTextBlockProps = {
  text: string;
  className?: string;
  paragraphClassName?: string;
};

/** Renders plain text with `**bold**`, `[text](url)` links, and blank-line paragraph breaks.
 * Single newlines become line breaks (not collapsed spaces) so price lists stay compact. */
export function FormattedTextBlock({
  text,
  className,
  paragraphClassName = SECTION_BODY_PARAGRAPH_CLASS,
}: FormattedTextBlockProps) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const paragraphs = trimmed.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <div className={cn(SECTION_BODY_WRAPPER_CLASS, className)}>
      {paragraphs.map((paragraph, index) => {
        const lines = paragraph.split("\n").map((line) => line.trimEnd());
        return (
          <p key={index} className={cn(paragraphClassName, index === 0 && "mt-0")}>
            {lines.map((line, lineIndex) => (
              <span key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                {renderFormattedInline(line.trim() ? line.trim() : "\u00a0")}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** Common in-page section anchors for admin link helper. */
export const PROJECT_PAGE_LINK_TARGETS = [
  { label: "Floor plans", href: "#unit-configuration" },
  { label: "Overview", href: "#about" },
  { label: "Amenities", href: "#amenities" },
  { label: "Location", href: "#location" },
  { label: "FAQ", href: "#faq" },
  { label: "Videos", href: "#videos" },
  { label: "360° tour", href: "#virtual-tour" },
  { label: "Developer", href: "#developer" },
] as const;
