/** Shared modal layout tokens — compact centered card. */

export const MODAL_CONTENT_SHELL = "max-w-sm";

export const MODAL_HEADER =
  "relative shrink-0 border-b border-border bg-primary px-4 py-3 text-left text-primary-foreground";

export const MODAL_BODY =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 [-webkit-overflow-scrolling:touch]";

/** Portal-based modals (Book Visit, Expert, WhatsApp gate) */
export const MODAL_PORTAL_ROOT =
  "fixed inset-0 z-50 flex items-center justify-center p-4";

export const MODAL_PORTAL_PANEL =
  "relative flex w-full max-w-sm max-h-[min(85dvh,calc(100dvh-2rem))] flex-col overflow-hidden rounded-2xl bg-background shadow-xl";

export const MODAL_PORTAL_PANEL_WIDE =
  "relative flex w-full max-w-md max-h-[min(85dvh,calc(100dvh-2rem))] flex-col overflow-hidden rounded-2xl bg-background shadow-xl sm:max-w-lg";

export const MODAL_PORTAL_HEADER =
  "flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3";

export const MODAL_PORTAL_BODY =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 [-webkit-overflow-scrolling:touch]";
