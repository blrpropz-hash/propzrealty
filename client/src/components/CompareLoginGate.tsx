import { Link } from "react-router-dom";
import { GitCompareArrows, LogIn } from "lucide-react";

type CompareLoginGateProps = {
  open: boolean;
  loginRedirect?: string;
  /** When false, backdrop and close button cannot dismiss the gate. */
  dismissible?: boolean;
  onClose?: () => void;
};

export default function CompareLoginGate({
  open,
  loginRedirect = "/compare",
  dismissible = false,
  onClose,
}: CompareLoginGateProps) {
  if (!open) return null;

  const loginUrl = `/login?redirect=${encodeURIComponent(loginRedirect)}`;

  return (
    <div className="fixed inset-0 z-[190] flex items-end justify-center p-4 sm:items-center sm:p-6">
      {dismissible ? (
        <button
          type="button"
          className="absolute inset-0 bg-foreground/40 backdrop-blur-[2px]"
          aria-label="Close"
          onClick={onClose}
        />
      ) : (
        <div className="absolute inset-0 bg-foreground/40 backdrop-blur-[2px]" aria-hidden />
      )}
      <div
        role="dialog"
        aria-modal
        aria-labelledby="compare-login-title"
        className="relative w-full max-w-sm rounded-3xl border border-border/50 bg-card p-7 shadow-xl animate-fade-in"
      >

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <GitCompareArrows className="h-5 w-5 text-primary" />
        </div>

        <h3 id="compare-login-title" className="mt-4 text-center font-display text-xl font-semibold text-foreground">
          Sign in to view comparison
        </h3>
        <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
          You can add projects to compare without an account. Sign in with OTP to unlock the full side-by-side
          comparison, insights, and recommendations.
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
