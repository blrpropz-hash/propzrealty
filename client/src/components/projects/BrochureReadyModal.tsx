import { Download, FileText, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MODAL_BODY, MODAL_CONTENT_SHELL, MODAL_HEADER } from "@/lib/modalLayout";

type Props = {
  open: boolean;
  onClose: () => void;
  brochureUrl: string;
  projectName?: string;
  onOpenBrochure: () => void;
};

/** Post-download follow-up — same shell as LoginModal. */
export default function BrochureReadyModal({
  open,
  onClose,
  brochureUrl,
  projectName,
  onOpenBrochure,
}: Props) {
  if (!brochureUrl) return null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent hideClose flush className={MODAL_CONTENT_SHELL}>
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
            Your brochure is ready
          </DialogTitle>
          <DialogDescription className="text-sm text-primary-foreground/80">
            {projectName
              ? `Open or download the brochure for ${projectName}.`
              : "Open or download the project brochure."}
          </DialogDescription>
        </DialogHeader>

        <div className={MODAL_BODY}>
          <div className="space-y-2.5">
            <Button
              type="button"
              className="h-11 w-full rounded-xl font-semibold"
              onClick={onOpenBrochure}
            >
              <FileText className="h-4 w-4" />
              <span className="ml-2">Open brochure</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full rounded-xl font-semibold"
              onClick={onOpenBrochure}
            >
              <Download className="h-4 w-4" />
              <span className="ml-2">Download again</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
