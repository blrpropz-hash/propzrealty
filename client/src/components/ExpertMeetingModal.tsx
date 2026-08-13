import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, CheckCircle2, Loader2, Phone, ShieldCheck, User, X } from "lucide-react";
import { requestOtp, verifyOtp } from "@/services/otpService";
import { createExpertMeeting } from "@/services/expertMeetingService";
import { trackScheduleSuccess } from "@/lib/metaEvents";
import { getAuthChangeEventName, getStoredUser, isSiteUserLoggedIn } from "@/services/authService";
import { DataConsentField, validateDataConsent } from "@/components/marketing/DataConsentField";
import {
  MODAL_PORTAL_BODY,
  MODAL_PORTAL_PANEL_WIDE,
  MODAL_PORTAL_ROOT,
} from "@/lib/modalLayout";

type Step = "details" | "otp" | "schedule" | "success";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Attribution source saved with the expert meeting */
  source?: string;
};

type CalendlyScheduledPayload = {
  event?: { uri?: string; start_time?: string };
  invitee?: { uri?: string };
};

const RESEND_COOLDOWN_SECONDS = 30;
const DEFAULT_CALENDLY_URL = "https://calendly.com";

const normalizePhone = (phone: string) => phone.replace(/\D/g, "").slice(-10);

const toIstDateTime = (isoString: string) => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  const d = parts.find((p) => p.type === "day")?.value;
  const hh = parts.find((p) => p.type === "hour")?.value;
  const mm = parts.find((p) => p.type === "minute")?.value;
  if (!y || !m || !d || !hh || !mm) return null;
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
};

const loadCalendlyScript = async () => {
  if (typeof window === "undefined") return;
  if ((window as Window & { Calendly?: unknown }).Calendly) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://assets.calendly.com/assets/external/widget.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Calendly widget")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://assets.calendly.com/assets/external/widget.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Calendly widget"));
    document.body.appendChild(script);
  });
};

export default function ExpertMeetingModal({
  open,
  onClose,
  source = "Website - Expert CTA",
}: Props) {
  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [bookingInfo, setBookingInfo] = useState<{ date?: string; time?: string }>({});
  const [isLoggedInUser, setIsLoggedInUser] = useState(false);
  const [dataConsent, setDataConsent] = useState(false);
  const calendlyContainerRef = useRef<HTMLDivElement | null>(null);
  const resendIntervalRef = useRef<number | null>(null);
  const hasInitializedCalendlyRef = useRef(false);
  const hasSubmittedBookingRef = useRef(false);

  const calendlyUrl = useMemo(() => {
    const fromEnv = String(import.meta.env.VITE_CALENDLY_EXPERT_MEETING_URL || "").trim();
    return fromEnv || DEFAULT_CALENDLY_URL;
  }, []);

  const resetState = () => {
    setStep(isSiteUserLoggedIn() ? "schedule" : "details");
    setOtp("");
    setOtpSessionId(null);
    setError("");
    setLoading(false);
    setBookingInfo({});
    setResendCountdown(0);
    hasInitializedCalendlyRef.current = false;
    hasSubmittedBookingRef.current = false;
    if (resendIntervalRef.current) {
      window.clearInterval(resendIntervalRef.current);
      resendIntervalRef.current = null;
    }
  };

  useEffect(() => {
    const syncAuth = () => {
      const loggedIn = isSiteUserLoggedIn();
      setIsLoggedInUser(loggedIn);
      if (!loggedIn) return;
      const user = getStoredUser();
      if (user?.name) setName((prev) => prev || String(user.name || ""));
      if (user?.phone) setPhone((prev) => prev || normalizePhone(String(user.phone || "")));
      if (!open) return;
      setStep("schedule");
    };

    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener(getAuthChangeEventName(), syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener(getAuthChangeEventName(), syncAuth);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      resetState();
      return;
    }
    if (isSiteUserLoggedIn()) {
      setStep("schedule");
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (resendIntervalRef.current) {
        window.clearInterval(resendIntervalRef.current);
        resendIntervalRef.current = null;
      }
    };
  }, []);

  const startResendCountdown = () => {
    setResendCountdown(RESEND_COOLDOWN_SECONDS);
    if (resendIntervalRef.current) {
      window.clearInterval(resendIntervalRef.current);
    }
    resendIntervalRef.current = window.setInterval(() => {
      setResendCountdown((prev) => {
        if (prev <= 1) {
          if (resendIntervalRef.current) {
            window.clearInterval(resendIntervalRef.current);
            resendIntervalRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const onRequestOtp = async () => {
    setError("");
    const normalizedPhone = normalizePhone(phone);
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    if (!/^\d{10}$/.test(normalizedPhone)) {
      setError("Phone number must be exactly 10 digits.");
      return;
    }
    const consentErrors: Record<string, string> = {};
    if (!validateDataConsent(dataConsent, consentErrors)) {
      setError(consentErrors.consent || "Please accept the privacy notice to continue.");
      return;
    }

    setLoading(true);
    try {
      const { sessionId } = await requestOtp(normalizedPhone);
      setOtpSessionId(sessionId);
      setStep("otp");
      startResendCountdown();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const onVerifyOtp = async () => {
    setError("");
    if (!otpSessionId) {
      setError("OTP session expired. Please request a new OTP.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);
    try {
      await verifyOtp(otpSessionId, otp, name);
      setStep("schedule");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed");
    } finally {
      setLoading(false);
    }
  };

  const onResendOtp = async () => {
    if (resendCountdown > 0) return;
    await onRequestOtp();
  };

  useEffect(() => {
    if (!open || step !== "schedule" || !calendlyContainerRef.current) return;
    if (hasInitializedCalendlyRef.current) return;

    let cancelled = false;
    const init = async () => {
      try {
        await loadCalendlyScript();
        if (cancelled || !calendlyContainerRef.current) return;
        const calendly = (window as Window & { Calendly?: { initInlineWidget: (cfg: Record<string, unknown>) => void } }).Calendly;
        if (!calendly) return;
        calendlyContainerRef.current.innerHTML = "";
        calendly.initInlineWidget({
          url: `${calendlyUrl}${calendlyUrl.includes("?") ? "&" : "?"}hide_gdpr_banner=1`,
          parentElement: calendlyContainerRef.current,
          prefill: { name: name.trim() },
        });
        hasInitializedCalendlyRef.current = true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load scheduling widget.");
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [open, step, calendlyUrl, name]);

  useEffect(() => {
    if (!open || step !== "schedule") return;
    const handleCalendlyEvent = async (ev: MessageEvent) => {
      if (!ev.origin.includes("calendly.com")) return;
      const eventName = ev.data?.event;
      if (eventName !== "calendly.event_scheduled") return;
      if (hasSubmittedBookingRef.current) return;
      hasSubmittedBookingRef.current = true;
      setLoading(true);
      setError("");
      try {
        const payload = (ev.data?.payload || {}) as CalendlyScheduledPayload;
        const inviteeUri = String(payload.invitee?.uri || "").trim();
        const eventUri = String(payload.event?.uri || "").trim();
        const eventStartTime = String(payload.event?.start_time || "").trim();
        const fallbackSlot = eventStartTime ? toIstDateTime(eventStartTime) : null;
        const storedUser = getStoredUser();
        const finalName = String(name || storedUser?.name || "").trim();
        const finalPhone = normalizePhone(String(phone || storedUser?.phone || ""));
        if (!finalName || !/^\d{10}$/.test(finalPhone)) {
          throw new Error("Missing name or phone. Please refresh and try booking again.");
        }

        const response = await createExpertMeeting({
          name: finalName,
          phone: finalPhone,
          calendlyInviteeUri: inviteeUri,
          calendlyEventUri: eventUri,
          meetingDate: fallbackSlot?.date,
          meetingTime: fallbackSlot?.time,
          source,
        });

        const data = (response?.data || {}) as { meetingDate?: string; meetingTime?: string };
        setBookingInfo({
          date: data.meetingDate,
          time: data.meetingTime,
        });
        trackScheduleSuccess({
          visitType: "expert_meeting",
          visitDate: data.meetingDate,
          visitTime: data.meetingTime,
          phone: finalPhone,
          name: finalName,
        });
        setStep("success");
      } catch (err) {
        hasSubmittedBookingRef.current = false;
        setError(err instanceof Error ? err.message : "Unable to save your booking.");
      } finally {
        setLoading(false);
      }
    };
    window.addEventListener("message", handleCalendlyEvent);
    return () => window.removeEventListener("message", handleCalendlyEvent);
  }, [open, step, name, phone]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className={`${MODAL_PORTAL_ROOT} z-[80]`}>
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`liquid-glass-panel ${MODAL_PORTAL_PANEL_WIDE}`}>
        <div className="flex shrink-0 items-center justify-between border-b px-4 py-3 sm:px-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Expert Consultation</p>
            <h3 className="text-base font-semibold text-foreground sm:text-lg">
              Schedule a meeting with expert
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className={`${MODAL_PORTAL_BODY} space-y-4`}>
          {step === "details" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-foreground">
                OTP verification is required before scheduling.
              </div>
              <label className="block">
                <span className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-foreground">
                  <User className="h-4 w-4 text-primary" /> Name
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/20 transition focus:ring-2"
                />
              </label>
              <label className="block">
                <span className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-foreground">
                  <Phone className="h-4 w-4 text-primary" /> Phone Number
                </span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(normalizePhone(e.target.value))}
                  placeholder="10-digit mobile number"
                  inputMode="numeric"
                  maxLength={10}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/20 transition focus:ring-2"
                />
              </label>
              <DataConsentField
                id="expert-meeting-consent"
                checked={dataConsent}
                onCheckedChange={setDataConsent}
              />
              <button
                type="button"
                onClick={onRequestOtp}
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-70"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                Send OTP
              </button>
            </div>
          )}

          {step === "otp" && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Enter OTP sent to +91 {normalizePhone(phone)} to continue.
              </p>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                inputMode="numeric"
                maxLength={6}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm tracking-[0.3em] outline-none ring-primary/20 transition focus:ring-2"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onVerifyOtp}
                  disabled={loading}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-70"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  Verify OTP
                </button>
                <button
                  type="button"
                  onClick={onResendOtp}
                  disabled={loading || resendCountdown > 0}
                  className="rounded-xl border border-border px-3 py-2.5 text-sm font-semibold text-foreground transition hover:bg-muted disabled:opacity-60"
                >
                  {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : "Resend OTP"}
                </button>
              </div>
            </div>
          )}

          {step === "schedule" && (
            <div className="space-y-3">
              {!isLoggedInUser ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-foreground">
                  Verified successfully. Please select your preferred slot.
                </div>
              ) : null}
              <p className="inline-flex items-center gap-1 text-sm text-foreground">
                <CalendarDays className="h-4 w-4 text-primary" />
                Select your preferred slot below.
              </p>
              <div ref={calendlyContainerRef} className="h-[68vh] min-h-[460px] w-full overflow-hidden rounded-xl border border-border bg-background sm:h-[72vh]" />
              {loading ? (
                <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving your booking...
                </div>
              ) : null}
            </div>
          )}

          {step === "success" && (
            <div className="space-y-3 text-center">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h4 className="text-lg font-semibold text-foreground">Meeting booked successfully</h4>
              <p className="text-sm text-muted-foreground">
                Your meeting details are captured. Our team will assist you in the scheduled slot.
              </p>
              {(bookingInfo.date || bookingInfo.time) && (
                <p className="text-sm font-medium text-foreground">
                  {bookingInfo.date || "Date confirmed"} {bookingInfo.time ? `at ${bookingInfo.time}` : ""}
                </p>
              )}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Close
              </button>
            </div>
          )}

          {error ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
