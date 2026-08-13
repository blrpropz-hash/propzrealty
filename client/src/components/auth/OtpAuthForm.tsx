import { FormEvent, useEffect, useRef, useState } from "react";
import { Loader2, Lock, RotateCcw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestOtp, verifyOtp } from "@/services/otpService";
import { isSiteUserLoggedIn } from "@/services/authService";
import { trackCompleteRegistrationSuccess } from "@/lib/metaEvents";
import { cn } from "@/lib/utils";
import { DataConsentField, validateDataConsent } from "@/components/marketing/DataConsentField";

type AuthStep = "form" | "otp";

type Props = {
  onSuccess?: () => void;
  /** Prefix for input ids when multiple forms may exist on a page. */
  idPrefix?: string;
  className?: string;
  /** Compact privacy copy for small popups. */
  compactConsent?: boolean;
  /** Tighter fields and spacing for compact centered popups. */
  compact?: boolean;
};

const RESEND_COOLDOWN_SECONDS = 30;
const isValidPhone = (d: string) => /^[6-9]\d{9}$/.test(d);

const getErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const r = (error as {
      response?: { data?: { message?: string; errors?: string[]; code?: string } };
    }).response;
    return r?.data?.errors?.[0] || r?.data?.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

/** Name + mobile OTP login — no separate signup flow. */
export default function OtpAuthForm({
  onSuccess,
  idPrefix = "auth",
  className = "",
  compactConsent = false,
  compact = false,
}: Props) {
  const [alreadyLoggedIn] = useState(() => isSiteUserLoggedIn());
  const [step, setStep] = useState<AuthStep>("form");
  const [name, setName] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [otpValue, setOtpValue] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dataConsent, setDataConsent] = useState(false);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const clearResend = () => {
    if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    resendTimerRef.current = null;
  };

  const reset = () => {
    setStep("form");
    setName("");
    setPhoneDigits("");
    setOtpSessionId(null);
    setOtpValue("");
    setResendCountdown(0);
    setLoading(false);
    setError("");
    setDataConsent(false);
    clearResend();
  };

  useEffect(() => {
    return () => clearResend();
  }, []);

  // Already signed in — skip phone/OTP and continue the gated action.
  useEffect(() => {
    if (!alreadyLoggedIn) return;
    onSuccessRef.current?.();
  }, [alreadyLoggedIn]);

  const startResendCountdown = () => {
    setResendCountdown(RESEND_COOLDOWN_SECONDS);
    clearResend();
    resendTimerRef.current = setInterval(() => {
      setResendCountdown((prev) => {
        if (prev <= 1) {
          clearResend();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const validateForm = () => {
    if (name.trim().length < 2) {
      setError("Enter your full name (at least 2 characters).");
      return false;
    }
    if (!isValidPhone(phoneDigits)) {
      setError("Enter a valid 10-digit mobile number starting with 6–9.");
      return false;
    }
    const consentErrors: Record<string, string> = {};
    if (!validateDataConsent(dataConsent, consentErrors)) {
      setError(consentErrors.consent || "Please accept the privacy notice to continue.");
      return false;
    }
    return true;
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;

    setLoading(true);
    try {
      const { sessionId } = await requestOtp(phoneDigits);
      setOtpSessionId(sessionId);
      setOtpValue("");
      setStep("otp");
      startResendCountdown();
    } catch (err) {
      setError(getErrorMessage(err, "Could not send SMS. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!otpSessionId) {
      setError("OTP session expired. Go back and request a new code.");
      return;
    }
    if (!/^\d{6}$/.test(otpValue)) {
      setError("Enter the 6-digit code from SMS.");
      return;
    }

    setLoading(true);
    try {
      const result = await verifyOtp(otpSessionId, otpValue, name.trim());
      if (result?.isNewUser) {
        trackCompleteRegistrationSuccess({ phone: phoneDigits, name: name.trim() });
      }
      reset();
      onSuccess?.();
    } catch (err) {
      setError(getErrorMessage(err, "Verification failed. Check the code and try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setLoading(true);
    try {
      const { sessionId } = await requestOtp(phoneDigits);
      setOtpSessionId(sessionId);
      setOtpValue("");
      startResendCountdown();
    } catch (err) {
      setError(getErrorMessage(err, "Could not resend SMS. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const maskedPhone =
    phoneDigits.length === 10
      ? `+91 ${phoneDigits.slice(0, 5)} ${phoneDigits.slice(5)}`
      : `+91 ${phoneDigits}`;

  const fieldH = compact ? "h-9" : "h-11";
  const labelCls = compact ? "text-xs font-medium" : "text-sm font-medium";
  const formGap = compact ? "space-y-2" : "space-y-2.5 sm:space-y-3";
  const btnH = compact ? "h-9 text-sm" : "h-11";

  if (alreadyLoggedIn) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-2 py-6 text-muted-foreground", className)}>
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className={compact ? "text-xs" : "text-sm"}>You are already signed in…</p>
      </div>
    );
  }

  return (
    <div className={className}>
      {error ? (
        <div
          className={cn(
            "mb-2 rounded-lg border border-destructive/25 bg-destructive/10 px-2.5 py-2 text-left text-destructive",
            compact ? "text-xs" : "text-sm",
          )}
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {step === "form" ? (
        <form onSubmit={handleSendOtp} className={cn("text-left", formGap)}>
          <div className="space-y-1">
            <label htmlFor={`${idPrefix}-name`} className={labelCls}>
              Full name
            </label>
            <Input
              id={`${idPrefix}-name`}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="As per your ID"
              className={cn(fieldH, "rounded-lg text-sm")}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={`${idPrefix}-phone`} className={labelCls}>
              Mobile number
            </label>
            <div className={cn("flex overflow-hidden rounded-lg border border-input bg-background", fieldH)}>
              <span className="flex shrink-0 items-center border-r border-input bg-muted/50 px-2.5 text-xs font-semibold text-muted-foreground">
                +91
              </span>
              <Input
                id={`${idPrefix}-phone`}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phoneDigits}
                onChange={(e) =>
                  setPhoneDigits(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="98765 43210"
                className={cn(fieldH, "min-w-0 flex-1 border-0 bg-transparent text-sm shadow-none focus-visible:ring-0")}
                maxLength={10}
              />
            </div>
          </div>
          <DataConsentField
            id={`${idPrefix}-consent`}
            checked={dataConsent}
            onCheckedChange={setDataConsent}
            compact={compactConsent || compact}
          />
          <Button
            type="submit"
            disabled={loading}
            className={cn("w-full rounded-full font-semibold", btnH)}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Smartphone className="h-3.5 w-3.5" />
            )}
            <span className="ml-1.5">Send login code</span>
          </Button>
        </form>
      ) : null}

      {step === "otp" ? (
        <form onSubmit={handleVerifyOtp} className={cn("text-left", formGap)}>
          <p className={cn("rounded-lg border border-border/50 bg-muted/30 px-2.5 py-2 text-muted-foreground", compact ? "text-xs" : "text-sm")}>
            Code sent to <span className="font-medium text-foreground">{maskedPhone}</span>
          </p>
          <Input
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otpValue}
            onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit code"
            maxLength={6}
            className={cn(compact ? "h-10 text-base tracking-[0.3em]" : "h-12 text-lg tracking-[0.35em]", "rounded-lg text-center font-mono")}
          />
          <Button type="submit" disabled={loading} className={cn("w-full rounded-full font-semibold", btnH)}>
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
            <span className="ml-1.5">Verify</span>
          </Button>
          <button
            type="button"
            disabled={loading || resendCountdown > 0}
            onClick={() => void handleResendOtp()}
            className="inline-flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-primary disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : "Resend code"}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setOtpValue("");
              setOtpSessionId(null);
              setError("");
            }}
            className="w-full text-center text-xs text-muted-foreground hover:text-foreground"
          >
            Change details
          </button>
        </form>
      ) : null}
    </div>
  );
}
