import { Link } from "react-router-dom";
import { Lock, LogIn, X } from "lucide-react";
import { MODAL_PORTAL_ROOT } from "@/lib/modalLayout";

type FloorPlanLoginGateProps = {
  open: boolean;
  onClose: () => void;
  loginRedirect: string;
  unitLabel?: string;
  projectName?: string;
  /** Admin-editable message (floor plans & master plan on request). */
  message?: string;
};

export default function FloorPlanLoginGate({
  open,
  onClose,
  loginRedirect,
  unitLabel,
  projectName,
  message,
}: FloorPlanLoginGateProps) {
  if (!open) return null;

  const loginUrl = `/login?redirect=${encodeURIComponent(loginRedirect)}`;

  return (
    <div className={`${MODAL_PORTAL_ROOT} z-[190] sm:p-6`}>
      <button
        type="button"
        className="absolute inset-0 bg-foreground/40 backdrop-blur-[2px]"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal
        aria-labelledby="fp-login-title"
        className="relative w-full max-w-sm rounded-t-2xl border border-border/50 bg-card p-6 shadow-xl animate-fade-in sm:rounded-3xl sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground hover:bg-muted"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Lock className="h-5 w-5 text-primary" />
        </div>

        <h3 id="fp-login-title" className="mt-4 text-center font-display text-xl font-semibold text-foreground">
          Floor plan on request
        </h3>
        <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
          {message?.trim()
            ? message.trim().replace(/\*\*/g, "")
            : unitLabel && projectName
              ? `Sign in to request the ${unitLabel} floor plan and master plan for ${projectName}. We will share layouts on WhatsApp.`
              : "Sign in to request floor plans and master plans. Full layouts are shared on WhatsApp after verification."}
        </p>

        <Link
          to={loginUrl}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground"
        >
          <LogIn className="h-4 w-4" />
          Sign in to continue
        </Link>
      </div>
    </div>
  );
}
