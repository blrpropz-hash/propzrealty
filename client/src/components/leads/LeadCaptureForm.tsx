import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataConsentField, validateDataConsent } from "@/components/marketing/DataConsentField";
import { createPublicLead } from "@/services/publicLeadService";
import { requestOtp, verifyOtp } from "@/services/otpService";
import {
  getAuthChangeEventName,
  getStoredUser,
  isSiteUserLoggedIn,
} from "@/services/authService";
import { isOtpBypassEnabled } from "@/lib/featureFlags";
import { formatMarketingContinueError } from "@/lib/marketingFormErrors";
import { getDeviceType, getPageUrl } from "@/lib/deviceType";
import { cn } from "@/lib/utils";

export type LeadCaptureContext = {
  leadSource: string;
  pageType: string;
  projectId?: string;
  projectName?: string;
  location?: string;
  /** Saved as projectInterested — must include "whypropz" for WhyPropz Google Sheet. */
  projectInterested?: string;
  successMessage?: string;
  submitLabel?: string;
  showPreferredArea?: boolean;
  /** Default true — Custom Search requires phone OTP before saving the lead. */
  requireOtp?: boolean;
};

type Props = {
  context: LeadCaptureContext;
  onSuccess?: () => void;
  className?: string;
  compact?: boolean;
};

type Step = "form" | "otp";

const isValidPhone = (d: string) => /^[6-9]\d{9}$/.test(d);

const resolveProjectInterested = (context: LeadCaptureContext) => {
  const explicit = String(context.projectInterested || "").trim();
  if (explicit) return explicit;
  const project = String(context.projectName || "").trim();
  if (project) return `WhyPropz Custom Search - ${project}`;
  return "WhyPropz Custom Search";
};

export default function LeadCaptureForm({
  context,
  onSuccess,
  className,
  compact = false,
}: Props) {
  const requireOtp = context.requireOtp !== false;
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredArea, setPreferredArea] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [dataConsent, setDataConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [skipOtp, setSkipOtp] = useState(() => isSiteUserLoggedIn());

  useEffect(() => {
    const syncAuth = () => {
      const loggedIn = isSiteUserLoggedIn();
      setSkipOtp(loggedIn);
      if (!loggedIn) return;
      const user = getStoredUser();
      if (!user) return;
      setName((prev) => prev || String(user.name || "").trim());
      setPhone((prev) => prev || String(user.phone || "").replace(/\D/g, "").slice(-10));
      setDataConsent(true);
    };
    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener(getAuthChangeEventName(), syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener(getAuthChangeEventName(), syncAuth);
    };
  }, []);

  const needsOtp = requireOtp && !skipOtp && !isOtpBypassEnabled();

  const validateForm = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter your full name";
    if (!isValidPhone(phone)) next.phone = "Enter a valid 10-digit mobile number";
    if (!skipOtp) validateDataConsent(dataConsent, next);
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const saveLead = async () => {
    const area = preferredArea.trim();
    await createPublicLead({
      name: name.trim(),
      phone,
      source: "Form",
      leadSource: context.leadSource,
      pageType: context.pageType,
      pageUrl: getPageUrl(),
      projectId: context.projectId,
      projectName: context.projectName,
      projectInterested: resolveProjectInterested(context),
      location: area || context.location || "",
      deviceType: getDeviceType(),
      note: area ? `Preferred area: ${area}` : undefined,
      dataConsent: true,
    });
  };

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (loading) return;
    if (!validateForm()) return;

    setLoading(true);
    try {
      if (!needsOtp) {
        await saveLead();
        onSuccess?.();
        return;
      }

      const { sessionId } = await requestOtp(phone);
      setOtpSessionId(sessionId);
      setOtp("");
      setStep("otp");
    } catch (err) {
      setError(formatMarketingContinueError(err, !needsOtp));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (loading) return;

    if (!otpSessionId) {
      setError("OTP session expired. Go back and request a new code.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setFieldErrors({ otp: "Enter a valid 6-digit OTP" });
      return;
    }

    setLoading(true);
    setFieldErrors({});
    try {
      await verifyOtp(otpSessionId, otp, name.trim());
      await saveLead();
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const { sessionId } = await requestOtp(phone);
      setOtpSessionId(sessionId);
      setOtp("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  if (step === "otp") {
    return (
      <form
        onSubmit={handleVerifyOtp}
        className={cn(compact ? "space-y-2.5" : "space-y-3", className)}
        noValidate
      >
        <div className={cn("rounded-lg border bg-muted/40", compact ? "p-2" : "p-3")}>
          <p className="font-body text-xs font-medium text-foreground">Verify OTP to continue</p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
            Enter the 6-digit code sent to +91 {phone}.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="lead-otp" className="font-body text-xs font-semibold text-foreground">
            OTP
          </label>
          <Input
            id="lead-otp"
            type="text"
            inputMode="numeric"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit OTP"
            autoComplete="one-time-code"
            disabled={loading}
            maxLength={6}
            aria-invalid={Boolean(fieldErrors.otp)}
          />
          {fieldErrors.otp ? <p className="text-xs text-destructive">{fieldErrors.otp}</p> : null}
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying…
            </>
          ) : (
            "Verify & Submit"
          )}
        </Button>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="text-[11px] font-medium text-muted-foreground underline-offset-2 hover:underline disabled:opacity-50"
            disabled={loading}
            onClick={() => {
              setStep("form");
              setOtp("");
              setOtpSessionId(null);
              setError("");
              setFieldErrors({});
            }}
          >
            Change number
          </button>
          <button
            type="button"
            className="text-[11px] font-medium text-primary underline-offset-2 hover:underline disabled:opacity-50"
            disabled={loading}
            onClick={() => void handleResendOtp()}
          >
            Resend OTP
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmitForm}
      className={cn(compact ? "space-y-2.5" : "space-y-3", className)}
      noValidate
    >
      <div className="space-y-1.5">
        <label htmlFor="lead-name" className="font-body text-xs font-semibold text-foreground">
          Name
        </label>
        <Input
          id="lead-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          autoComplete="name"
          disabled={loading}
          aria-invalid={Boolean(fieldErrors.name)}
        />
        {fieldErrors.name ? (
          <p className="text-xs text-destructive">{fieldErrors.name}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="lead-phone" className="font-body text-xs font-semibold text-foreground">
          Phone Number
        </label>
        <Input
          id="lead-phone"
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
          placeholder="10-digit mobile"
          autoComplete="tel"
          disabled={loading}
          aria-invalid={Boolean(fieldErrors.phone)}
        />
        {fieldErrors.phone ? (
          <p className="text-xs text-destructive">{fieldErrors.phone}</p>
        ) : null}
      </div>

      {context.showPreferredArea ? (
        <div className="space-y-1.5">
          <label
            htmlFor="lead-area"
            className="font-body text-xs font-semibold text-foreground"
          >
            Preferred Area <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Input
            id="lead-area"
            value={preferredArea}
            onChange={(e) => setPreferredArea(e.target.value)}
            placeholder="e.g. Whitefield, Sarjapur"
            disabled={loading}
          />
        </div>
      ) : null}

      {!skipOtp ? (
        <DataConsentField
          id={`lead-consent-${context.leadSource.replace(/\s+/g, "-").toLowerCase()}`}
          checked={dataConsent}
          onCheckedChange={setDataConsent}
          error={fieldErrors.consent}
          compact={compact}
        />
      ) : (
        <p className="text-[11px] leading-snug text-muted-foreground">
          Signed in — we will use your saved name and mobile. No OTP needed.
        </p>
      )}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
            {needsOtp ? "Sending OTP…" : "Submitting…"}
          </>
        ) : needsOtp ? (
          "Continue with OTP"
        ) : (
          context.submitLabel || "Submit"
        )}
      </Button>
    </form>
  );
}
