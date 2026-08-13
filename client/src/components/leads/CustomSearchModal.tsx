import { lazy, Suspense } from "react";
import { Search, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import type { LeadCaptureContext } from "@/components/leads/LeadCaptureForm";
import { getCustomSearchYoutubeEmbedUrl } from "@/lib/customSearchVideo";
import { cn } from "@/lib/utils";

const LeadCaptureForm = lazy(() => import("@/components/leads/LeadCaptureForm"));

type Props = {
  open: boolean;
  onClose: () => void;
  context: LeadCaptureContext;
  onSuccess: () => void;
};

/** Compact Custom Search promo — small floating card (mobile + desktop). */
export default function CustomSearchModal({
  open,
  onClose,
  context,
  onSuccess,
}: Props) {
  const embedUrl = getCustomSearchYoutubeEmbedUrl();
  const projectLabel = context.projectName?.trim();

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        hideClose
        flush
        className={cn(
          "flex max-h-[min(86dvh,580px)] flex-col overflow-hidden border-luxury-border bg-luxury-bg p-0 shadow-xl",
          "w-[min(calc(100%-2rem),280px)] max-w-[280px] rounded-xl",
          // Desktop: small floating card on the right
          "md:fixed md:left-auto md:right-5 md:top-auto md:bottom-24 md:w-[300px] md:max-w-[300px] md:translate-x-0 md:translate-y-0",
          "lg:right-6 lg:bottom-28",
        )}
      >
        <DialogTitle className="sr-only">Custom Search</DialogTitle>

        <div className="relative shrink-0 bg-black">
          <div className="relative aspect-video w-full overflow-hidden">
            {open ? (
              <iframe
                title="Custom Search video"
                src={embedUrl}
                className="absolute inset-0 h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : null}
          </div>

          <span className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-white">
            <Search className="h-2.5 w-2.5" aria-hidden />
            Search
          </span>

          <DialogClose
            className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/70"
            aria-label="Close"
          >
            <X className="h-3 w-3" aria-hidden />
          </DialogClose>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 pt-2.5">
          <h3 className="text-center font-display text-sm font-semibold leading-snug text-luxury-heading">
            Find your perfect match
          </h3>
          <p className="mt-0.5 text-center font-body text-[11px] leading-snug text-luxury-muted">
            {projectLabel
              ? `Preferences for ${projectLabel}`
              : "Budget & preferences — we shortlist for you."}
          </p>

          {open ? (
            <Suspense
              fallback={
                <div className="flex h-14 items-center justify-center">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-luxury-primary border-t-transparent" />
                </div>
              }
            >
              <LeadCaptureForm
                context={context}
                onSuccess={onSuccess}
                compact
                className="mt-2.5"
              />
            </Suspense>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
