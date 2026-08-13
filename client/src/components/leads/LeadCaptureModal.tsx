import { lazy, Suspense } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { LeadCaptureContext } from "@/components/leads/LeadCaptureForm";
import { MODAL_BODY, MODAL_CONTENT_SHELL, MODAL_HEADER } from "@/lib/modalLayout";

const LeadCaptureForm = lazy(() => import("@/components/leads/LeadCaptureForm"));

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  context: LeadCaptureContext;
  onSuccess: () => void;
};

export default function LeadCaptureModal({
  open,
  onClose,
  title,
  description,
  context,
  onSuccess,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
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
            {title}
          </DialogTitle>
          {description ? (
            <DialogDescription className="text-sm text-primary-foreground/80">
              {description}
            </DialogDescription>
          ) : null}
        </DialogHeader>
        <div className={MODAL_BODY}>
          {open ? (
            <Suspense
              fallback={
                <div className="flex h-32 items-center justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              }
            >
              <LeadCaptureForm context={context} onSuccess={onSuccess} />
            </Suspense>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
