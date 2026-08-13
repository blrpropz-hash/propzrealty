import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import OtpAuthForm from "@/components/auth/OtpAuthForm";
import { MODAL_BODY, MODAL_CONTENT_SHELL, MODAL_HEADER } from "@/lib/modalLayout";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Called after successful login — run pending actions here. */
  onSuccess?: () => void;
  title?: string;
  description?: string;
};

/** In-page OTP login popup — stays on the current project page. */
export default function LoginModal({
  open,
  onClose,
  onSuccess,
  title = "Login to continue",
  description = "Enter your name and mobile number. We will send a one-time code.",
}: Props) {
  const handleSuccess = () => {
    onSuccess?.();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent hideClose flush className={MODAL_CONTENT_SHELL}>
        <DialogHeader className={cn(MODAL_HEADER, "py-2.5")}>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-2.5 top-2.5 rounded-full bg-white/15 p-1 hover:bg-white/25"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <DialogTitle className="pr-7 font-display text-base font-semibold">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs text-primary-foreground/80">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className={MODAL_BODY}>
          <OtpAuthForm
            key={open ? "login-open" : "login-closed"}
            idPrefix="modal"
            compact
            compactConsent
            onSuccess={handleSuccess}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
