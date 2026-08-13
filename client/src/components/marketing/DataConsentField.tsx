import { Link } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

type DataConsentFieldProps = {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  error?: string;
  className?: string;
  /** Shorter copy for constrained popups / bottom sheets. */
  compact?: boolean;
};

export function DataConsentField({
  id = "data-consent",
  checked,
  onCheckedChange,
  error,
  className,
  compact = false,
}: DataConsentFieldProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-start gap-2.5">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(value) => onCheckedChange(value === true)}
          className="mt-0.5 shrink-0"
          aria-invalid={Boolean(error)}
        />
        <label
          htmlFor={id}
          className={cn(
            "cursor-pointer leading-snug text-muted-foreground",
            compact ? "text-[11px]" : "text-xs leading-relaxed",
          )}
        >
          {compact ? (
            <>
              I agree to the{" "}
              <Link
                to="/privacy-policy"
                className="text-primary underline underline-offset-2 hover:text-primary/90"
              >
                Privacy Policy
              </Link>{" "}
              and consent to contact via phone, WhatsApp, or email for property assistance.
            </>
          ) : (
            <>
              I agree to the{" "}
              <Link
                to="/privacy-policy"
                className="text-primary underline underline-offset-2 hover:text-primary/90"
              >
                Privacy Policy
              </Link>{" "}
              and consent to Propz Realty contacting me by phone, WhatsApp, or email for
              property assistance. I understand my details may be shared with relevant
              developers to coordinate site visits.
            </>
          )}
        </label>
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export const DATA_CONSENT_ERROR = "Please accept the privacy notice to continue.";

export function validateDataConsent(consented: boolean, errors: Record<string, string>): boolean {
  if (!consented) {
    errors.consent = DATA_CONSENT_ERROR;
    return false;
  }
  return true;
}
