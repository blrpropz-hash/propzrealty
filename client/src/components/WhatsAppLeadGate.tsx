import { useState } from "react";
import { Loader2, MessageCircle, Phone, User, X } from "lucide-react";
import { requestOtp, verifyOtp } from "@/services/otpService";
import { submitLead } from "@/services/leadService";
import { isOtpBypassEnabled } from "@/lib/featureFlags";
import { formatMarketingContinueError } from "@/lib/marketingFormErrors";

type Step = "form" | "otp";

type WhatsAppLeadGateProps = {
  isOpen: boolean;
  onClose: () => void;
  whatsappUrl: string;
  projectInterested?: string;
  location?: string;
};

export default function WhatsAppLeadGate({
  isOpen,
  onClose,
  whatsappUrl,
  projectInterested = "WhyPropz WhatsApp CTA",
  location = "WhyPropz",
}: WhatsAppLeadGateProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>("form");
  const [errors, setErrors] = useState<Record<string, string>>({});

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

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRequestOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      if (isOtpBypassEnabled()) {
        await submitLead({
          name: name.trim(),
          phone,
          source: "WhatsApp",
          projectInterested,
          location,
        });
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        resetAndClose();
        return;
      }
      const { sessionId, devOtp } = await requestOtp(phone);
      setOtpSessionId(sessionId);
      setStep("otp");
      if (devOtp) {
        setOtp(devOtp);
      }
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

      await submitLead({
        name: name.trim(),
        phone,
        source: "WhatsApp",
        projectInterested,
        location,
      });

      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      resetAndClose();
    } catch {
      setErrors({ otp: "Verification failed. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/60 backdrop-blur-sm" onClick={resetAndClose} />

      <div className="relative w-full max-w-md rounded-2xl border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h3 className="text-lg font-bold">Continue to WhatsApp</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {isOtpBypassEnabled() ? "We’ll save your details and open WhatsApp." : "Verify with OTP to continue"}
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

        <div className="p-5">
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

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
                {loading
                  ? isOtpBypassEnabled()
                    ? "Opening…"
                    : "Requesting OTP..."
                  : isOtpBypassEnabled()
                    ? "Continue to WhatsApp"
                    : "Continue with OTP"}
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
                {import.meta.env.VITE_USE_DUMMY_OTP === "true" ? (
                  <>
                    <span className="font-medium text-foreground">Dev mode:</span> no SMS — use the dummy OTP shown in the field (must match server{" "}
                    <code className="rounded bg-muted px-1">DEV_DUMMY_OTP</code>).
                  </>
                ) : (
                  "Enter the 6-digit OTP sent to your phone."
                )}
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                  <Phone className="h-4 w-4 text-primary" /> OTP
                </label>
                <input
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full rounded-xl border bg-background px-4 py-3 text-sm"
                  placeholder="6-digit OTP"
                  maxLength={6}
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
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
