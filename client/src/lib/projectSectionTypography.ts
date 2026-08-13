/** Shared typography for project detail sections (admin heading / subheading / paragraphs). */

export const SECTION_PANEL_PADDING = "p-3.5 sm:p-4 md:p-4.5 lg:p-5";

export const SECTION_TITLE_CLASS =
  "font-display text-[1.2rem] font-bold leading-[1.25] tracking-tight text-foreground sm:text-xl md:text-[1.35rem] md:leading-[1.2]";

/** Header row: icon + title block */
export const SECTION_HEADER_ROW_CLASS = "flex items-start gap-3 sm:gap-3.5";

export const SECTION_ICON_WRAP_CLASS =
  "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 sm:h-9 sm:w-9";

export const SECTION_HEADER_TEXT_CLASS = "min-w-0 flex-1 space-y-1 sm:space-y-1.5";

/** Standard subheading under the section title */
export const SECTION_LEAD_CLASS =
  "font-body text-sm font-medium leading-relaxed text-muted-foreground sm:text-[15px] sm:leading-relaxed";

/** Short tagline-style subheading (e.g. LIVE CONNECT GROW) */
export const SECTION_TAGLINE_CLASS =
  "font-body text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80 sm:text-xs sm:tracking-[0.2em]";

export const SECTION_BODY_PARAGRAPH_CLASS =
  "w-full max-w-full text-left font-body text-sm leading-[1.65] text-foreground/88 [text-wrap:pretty] sm:text-[15px] sm:leading-[1.7]";

/** Readable measure; always full width of the card (max-width only caps line length on sm+) */
export const SECTION_BODY_WRAPPER_CLASS =
  "w-full max-w-full shrink-0 space-y-2.5 sm:max-w-3xl sm:space-y-3";

/** Divider + content area below header */
export const SECTION_CONTENT_DIVIDER_CLASS =
  "mt-3 border-t border-border/35 pt-3 sm:mt-3.5 sm:pt-3.5";

/** Vertical rhythm between blocks inside content area (block stack — avoids flex shrink bugs) */
export const SECTION_CONTENT_STACK_CLASS = "w-full space-y-3 sm:space-y-3.5";

export const SECTION_HELPER_CLASS =
  "w-full max-w-none rounded-xl border border-border/40 bg-muted/20 px-3 py-2.5 font-body text-sm leading-relaxed text-muted-foreground sm:max-w-3xl sm:px-3.5 sm:text-[15px] sm:leading-relaxed";

/** @deprecated use SECTION_HEADER_ROW_CLASS */
export const SECTION_HEADER_CLASS = SECTION_HEADER_ROW_CLASS;

/** Pick tagline vs normal subheading styles from admin text */
export function getSectionLeadClassName(lead: string): string {
  const trimmed = lead.trim();
  if (!trimmed) return SECTION_LEAD_CLASS;
  const letters = trimmed.replace(/[^A-Za-z]/g, "");
  const upperRatio = letters.length
    ? letters.split("").filter((c) => c === c.toUpperCase() && c !== c.toLowerCase()).length / letters.length
    : 0;
  const isShortTagline = trimmed.length <= 72 && (upperRatio > 0.85 || trimmed === trimmed.toUpperCase());
  return isShortTagline ? SECTION_TAGLINE_CLASS : SECTION_LEAD_CLASS;
}
