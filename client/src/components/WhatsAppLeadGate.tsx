import { useState, useRef, useEffect } from "react";
import { Loader2, MessageCircle, Phone, User, X, RotateCcw } from "lucide-react";
import { requestOtp, verifyOtp } from "@/services/otpService";
import { submitLead } from "@/services/leadService";
import { isOtpBypassEnabled } from "@/lib/featureFlags";
import { formatMarketingContinueError } from "@/lib/marketingFormErrors";
import { trackCta } from "@/lib/ctaTracker";
import type { MetaProjectContext } from "@/lib/metaPixel";
import { getStoredUser, getAuthChangeEventName, isSiteUserLoggedIn } from "@/services/authService";
import { DataConsentField, validateDataConsent } from "@/components/marketing/DataConsentField";
import {
  MODAL_PORTAL_BODY,
  MODAL_PORTAL_HEADER,
  MODAL_PORTAL_PANEL,
  MODAL_PORTAL_ROOT,
} from "@/lib/modalLayout";

type Step = "form" | "otp";

const RESEND_COOLDOWN_SECONDS = 30;

type WhatsAppLeadGateProps = {
  isOpen: boolean;
  onClose: () => void;
  whatsappUrl: string;
  projectInterested?: string;
  location?: string;
  /** Rich project context for Meta Lead custom_data */
  project?: MetaProjectContext;
  /** Fired after lead is saved successfully (before WhatsApp opens). */
  onLeadSuccess?: () => void;
  leadSource?: string;
  pageType?: string;
  projectId?: string;
  projectName?: string;
};

export default function WhatsAppLeadGate({
  isOpen,
  onClose,
  whatsappUrl,
  projectInterested = "WhyPropz WhatsApp CTA",
  location = "WhyPropz",
  project,
  onLeadSuccess,
  leadSource,
  pageType,
  projectId,
  projectName,
}: WhatsAppLeadGateProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>("form");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resendCountdown, setResendCountdown] = useState(0);
  const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [skipOtpForLoggedInCustomer, setSkipOtpForLoggedInCustomer] = useState(false);
  const [dataConsent, setDataConsent] = useState(false);

  const leadAttrs = {
    leadSource,
    pageType,
    projectId,
    projectName,
  };

  // Sync auth state
  useEffect(() => {
    const syncAuth = () => {
      const valid = isSiteUserLoggedIn();
      const user = getStoredUser();
      setSkipOtpForLoggedInCustomer(valid);
      if (valid && user) {
        setName((prev) => prev || user.name);
        setPhone((prev) => prev || user.phone.replace(/\D/g, "").slice(0, 10));
      }
    };
    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener(getAuthChangeEventName(), syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener(getAuthChangeEventName(), syncAuth);
    };
  }, []);

  // When logged in and modal opens — skip the form entirely, open WhatsApp directly
  useEffect(() => {
    if (!isOpen || !skipOtpForLoggedInCustomer) return;
    const user = getStoredUser();
    if (!user) return;

    const userName = user.name;
    const userPhone = user.phone.replace(/\D/g, "").slice(0, 10);

    void submitLead(
      {
        name: userName,
        phone: userPhone,
        source: "WhatsApp",
        projectInterested,
        location,
        ...leadAttrs,
      },
      { contactMethod: "whatsapp", project },
    )
      .then(() => {
        onLeadSuccess?.();
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        onClose();
      })
      .catch(() => {});
  }, [isOpen, skipOtpForLoggedInCustomer]); // eslint-disable-line react-hooks/exhaustive-deps

  const startResendCountdown = () => {
    setResendCountdown(RESEND_COOLDOWN_SECONDS);
    if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    resendTimerRef.current = setInterval(() => {
      setResendCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(resendTimerRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    };
  }, []);

  if (!isOpen) {
    return null;
  }

  const resetAndClose = () => {
    setName("");
    setPhone("");
    setOtp("");
    setOtpSessionId(null);
    setStep("form");
    setLoading(false);
    setErrors({});
    setResendCountdown(0);
    setDataConsent(false);
    if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    onClose();
  };

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) {
      nextErrors.name = "Name is required";
    }

    if (!/^\d{10}$/.test(phone)) {
      nextErrors.phone = "Phone number must be exactly 10 digits";
    }

    if (!skipOtpForLoggedInCustomer) validateDataConsent(dataConsent, nextErrors);

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRequestOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setErrors({});

    try {
      // Already logged in — skip OTP entirely
      if (skipOtpForLoggedInCustomer || isOtpBypassEnabled()) {
        await submitLead(
          {
            name: name.trim(),
            phone,
            source: "WhatsApp",
            projectInterested,
            location,
            ...leadAttrs,
          },
          { contactMethod: "whatsapp", project },
        );
        onLeadSuccess?.();
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        resetAndClose();
        return;
      }
      const { sessionId } = await requestOtp(phone);
      setOtpSessionId(sessionId);
      setOtp("");
      setStep("otp");
      startResendCountdown();
    } catch (err) {
      console.error("WhatsAppLeadGate continue:", err);
      setErrors({ form: formatMarketingContinueError(err, isOtpBypassEnabled()) });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndContinue = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!otpSessionId) {
      setErrors({ otp: "Please request OTP again." });
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: "Enter a valid 6-digit OTP." });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      await verifyOtp(otpSessionId, otp, name.trim());
    } catch (otpErr) {
      console.error("OTP verify error:", otpErr);
      setErrors({ otp: otpErr instanceof Error ? otpErr.message : "Verification failed. Please try again." });
      setLoading(false);
      return;
    }

    try {
      await submitLead(
        {
          name: name.trim(),
          phone,
          source: "WhatsApp",
          projectInterested,
          location,
          ...leadAttrs,
        },
        { contactMethod: "whatsapp", project },
      );
      trackCta({ ctaType: "whatsapp", project: projectInterested, phone });
      onLeadSuccess?.();
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      resetAndClose();
    } catch (leadErr) {
      console.error("Lead submit error:", leadErr);
      setErrors({ otp: leadErr instanceof Error ? leadErr.message : "Submission failed. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`${MODAL_PORTAL_ROOT} z-[120]`}>
      <div className="absolute inset-0 bg-foreground/60 backdrop-blur-sm" onClick={resetAndClose} />

      <div className={`liquid-glass-panel ${MODAL_PORTAL_PANEL}`}>
        <div className={MODAL_PORTAL_HEADER}>
          <div>
            <h3 className="text-lg font-bold">Continue to WhatsApp</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {(skipOtpForLoggedInCustomer || isOtpBypassEnabled()) ? "We'll save your details and open WhatsApp." : "Verify with OTP to continue"}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-full p-2 transition-colors hover:bg-muted"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={MODAL_PORTAL_BODY}>
          {step === "form" ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              {errors.form && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                  {errors.form}
                </div>
              )}

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                  <User className="h-4 w-4 text-primary" /> Name
                </label>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="w-full rounded-xl border bg-background px-4 py-3 text-sm"
                  placeholder="Enter your full name"
                />
                {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                  <Phone className="h-4 w-4 text-primary" /> Phone Number
                </label>
                <div className="flex gap-2">
                  <span className="rounded-xl border bg-muted px-3 py-3 text-sm">+91</span>
                  <input
                    value={phone}
                    onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="w-full rounded-xl border bg-background px-4 py-3 text-sm"
                    placeholder="10-digit number"
                    maxLength={10}
                  />
                </div>
                {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone}</p>}
              </div>

              <DataConsentField
                id="whatsapp-lead-consent"
                checked={dataConsent}
                onCheckedChange={setDataConsent}
                error={errors.consent}
              />

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
                {loading
                  ? (skipOtpForLoggedInCustomer || isOtpBypassEnabled()) ? "Opening..." : "Requesting OTP..."
                  : (skipOtpForLoggedInCustomer || isOtpBypassEnabled()) ? "Continue to WhatsApp" : "Continue with OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyAndContinue} className="space-y-4">
              {errors.otp && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                  {errors.otp}
                </div>
              )}

              <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
                OTP sent to <span className="font-semibold">+91 {phone}</span>. Enter the 6-digit code below.
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                  <Phone className="h-4 w-4 text-primary" /> OTP
                </label>
                <input
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full rounded-xl border bg-background px-4 py-3 text-sm tracking-widest"
                  placeholder="6-digit OTP"
                  maxLength={6}
                  autoFocus
                  inputMode="numeric"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
                {loading ? "Verifying..." : "Verify & Open WhatsApp"}
              </button>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={() => setStep("form")}
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  Change number
                </button>
                {resendCountdown > 0 ? (
                  <span>Resend in {resendCountdown}s</span>
                ) : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={async () => {
                      setLoading(true);
                      setErrors({});
                      try {
                        const { sessionId } = await requestOtp(phone);
                        setOtpSessionId(sessionId);
                        setOtp("");
                        startResendCountdown();
                      } catch (err) {
                        setErrors({ otp: err instanceof Error ? err.message : "Failed to resend OTP." });
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" /> Resend OTP
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
