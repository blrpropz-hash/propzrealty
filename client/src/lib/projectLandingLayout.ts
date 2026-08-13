/**
 * Premium project landing tokens — Propz brand, compact density,
 * 1280 container (Sobha / Prestige / reference lead-gen rhythm).
 */
export const LANDING_PAGE_SHELL = "min-h-screen bg-background";

/** Max 1280 · pad 16 / 20 / 24 */
export const LANDING_INNER =
  "mx-auto w-full max-w-[1280px] px-4 sm:px-5 md:px-6";

/** Optional pad-only rail for lower full-bleed sections (gallery / location). */
export const LANDING_PAD = "px-4 sm:px-5 md:px-6 lg:px-8";

/** Section rhythm — dense, no decorative empty air */
export const LANDING_SECTION = "scroll-mt-40 py-8 sm:py-10 lg:py-12";

/** Single page canvas — #f5ecdd (matches --background) */
export const LANDING_BAND_CREAM = "bg-background";

/** @deprecated Use bg-background — one canvas color sitewide on landing */
export const LANDING_BAND_SOFT = "bg-background";

export const LANDING_BAND_WHITE = "bg-card";
export const LANDING_BAND_DARK = "bg-[#1c0604]";

/**
 * Hero media — reference-style clamp height, object-cover only.
 */
export const LANDING_HERO_FRAME =
  "relative w-full overflow-hidden h-[clamp(300px,46vw,560px)] lg:h-[clamp(420px,50vw,640px)]";

export const LANDING_SURFACE =
  "rounded-2xl border border-[#ece4dd] bg-card text-card-foreground shadow-[0_2px_10px_rgba(12,24,20,0.06)]";

export const LANDING_PANEL =
  "overflow-hidden rounded-2xl border border-[#ece4dd] bg-card text-card-foreground shadow-[0_2px_10px_rgba(12,24,20,0.06)]";

export const LANDING_BTN_PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 font-body text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90";

export const LANDING_BTN_SECONDARY =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 font-body text-sm font-bold text-foreground transition hover:border-primary hover:text-primary";
