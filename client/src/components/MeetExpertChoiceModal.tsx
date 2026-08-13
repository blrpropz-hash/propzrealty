import { lazy, Suspense, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MODAL_CONTENT_SHELL, MODAL_HEADER } from "@/lib/modalLayout";

const ExpertMeetingModal = lazy(() => import("@/components/ExpertMeetingModal"));

type Props = {
  open: boolean;
  onClose: () => void;
  /** Kept for API compatibility; compare path is hidden on public surfaces. */
  onCompareSuccess?: () => void;
};

export default function MeetExpertChoiceModal({
  open,
  onClose,
}: Props) {
  const [showExpert, setShowExpert] = useState(false);

  return (
    <>
      <Dialog
        open={open && !showExpert}
        onOpenChange={(v) => !v && onClose()}
      >
        <DialogContent className={MODAL_CONTENT_SHELL} hideClose flush>
          <DialogHeader className={MODAL_HEADER}>
            <button
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 rounded-full bg-white/15 p-1.5 hover:bg-white/25"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <DialogTitle className="pr-8 font-display text-lg font-semibold">
              How can we help?
            </DialogTitle>
            <DialogDescription className="text-sm text-primary-foreground/80">
              Connect with a Propz Realty Property Advisor
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2.5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => setShowExpert(true)}
              className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-left transition hover:border-primary hover:bg-primary/5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CalendarDays className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-body text-sm font-bold text-foreground">
                  Meet Expert
                </span>
                <span className="block font-body text-xs text-muted-foreground">
                  Schedule a call with our property advisor
                </span>
              </span>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {showExpert ? (
        <Suspense fallback={null}>
          <ExpertMeetingModal
            open={showExpert}
            onClose={() => {
              setShowExpert(false);
              onClose();
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
