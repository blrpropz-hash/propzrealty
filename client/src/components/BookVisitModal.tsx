import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Calendar, Clock, User, Phone, Loader2, RotateCcw } from "lucide-react";

const RESEND_COOLDOWN_SECONDS = 30;
import { useLocation, useNavigate } from "react-router-dom";
import { getAuthChangeEventName, getStoredUser, isSiteUserLoggedIn } from "@/services/authService";
import { submitLead } from "@/services/leadService";
import { createPublicLead } from "@/services/publicLeadService";
import { isOtpBypassEnabled } from "@/lib/featureFlags";
import { bookSiteVisit, bookSiteVisitsBatch } from "@/services/siteVisitService";
import { requestOtp, verifyOtp } from "@/services/otpService";
import { markSiteVisitBookingComplete, SITE_VISIT_THANK_YOU_PATH } from "@/lib/siteVisitThankYou";
import { trackScheduleSuccess } from "@/lib/metaEvents";
import { DataConsentField, validateDataConsent } from "@/components/marketing/DataConsentField";
import {
  MODAL_PORTAL_BODY,
  MODAL_PORTAL_HEADER,
  MODAL_PORTAL_PANEL,
  MODAL_PORTAL_ROOT,
} from "@/lib/modalLayout";

export type BookVisitProject = {
  projectId?: string;
  projectName: string;
  projectLocation?: string;
};

interface BookVisitModalProps {
  projectName: string;
  projectId?: string;
  projectLocation?: string;
  /** When set, books one site visit per project (shortlist area booking). */
  batchProjects?: BookVisitProject[];
  onClose: () => void;
}

type Step = "form" | "otp";

export default function BookVisitModal({
  projectName,
  projectId,
  projectLocation,
  batchProjects,
  onClose,
}: BookVisitModalProps) {
  const visitTargets: BookVisitProject[] =
    batchProjects && batchProjects.length > 0
      ? batchProjects
      : [{ projectId, projectName, projectLocation }];

  const dateInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [otp, setOtp] = useState("");
  const [hasCustomerAuth, setHasCustomerAuth] = useState(() => isSiteUserLoggedIn());
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [dataConsent, setDataConsent] = useState(false);
  const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fireScheduleMeta = () => {
    trackScheduleSuccess({
      projectName,
      visitDate: date,
      visitTime: time,
      visitType: projectId ? "site_visit" : "visit_request",
      phone,
      name,
      project: {
        id: projectId,
        name: projectName,
        location: projectLocation,
      },
    });
  };

  const redirectToThankYou = () => {
    markSiteVisitBookingComplete();
    onClose();
    navigate(SITE_VISIT_THANK_YOU_PATH, { state: { projectName: projectName.trim() } });
  };

  const startResendCountdown = () => {
    setResendCountdown(RESEND_COOLDOWN_SECONDS);
    if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    resendTimerRef.current = setInterval(() => {
      setResendCountdown((prev) => {
        if (prev <= 1) { clearInterval(resendTimerRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => { if (resendTimerRef.current) clearInterval(resendTimerRef.current); };
  }, []);

  const getErrorMessage = (error: unknown, fallback: string) => {
    if (typeof error === "object" && error !== null && "response" in error) {
      const response = (error as { response?: { data?: { message?: string } } }).response;
      return response?.data?.message || fallback;
    }

    if (error instanceof Error && error.message) {
      return error.message;
    }

    return fallback;
  };

  useEffect(() => {
    const syncAuth = () => {
      const isEligibleUser = isSiteUserLoggedIn();
      const user = getStoredUser();

      setHasCustomerAuth(isEligibleUser);

      if (isEligibleUser && user?.name) {
        setName((currentValue) => currentValue || user.name);
      }

      if (isEligibleUser && user?.phone) {
        setPhone((currentValue) => currentValue || user.phone.replace(/\D/g, "").slice(0, 10));
      }

      if (!isEligibleUser) {
        setName("");
        setPhone("");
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

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Name is required";
    if (!/^\d{10}$/.test(phone)) errs.phone = "Phone number must be exactly 10 digits";
    if (!date) {
      errs.date = "Date is required";
    } else {
      const selectedDate = new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        errs.date = "Cannot select previous dates";
      }
    }
    if (!time) errs.time = "Time is required";
    if (!hasCustomerAuth) validateDataConsent(dataConsent, errs);
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Get today's date in YYYY-MM-DD format for min attribute
  const todayDate = new Date().toISOString().split("T")[0];

  const ensureOtp = async () => {
    if (hasCustomerAuth) return;
    const { sessionId } = await requestOtp(phone);
    setOtpSessionId(sessionId);
    setOtp("");
    setStep("otp");
    startResendCountdown();
  };

  const handleResendOtp = async () => {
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
  };

  const verifyAndLogin = async () => {
    if (!otpSessionId) {
      throw new Error("OTP session expired. Please request a new code.");
    }
    // verifyOtp now throws friendly messages for all Firebase/server errors
    await verifyOtp(otpSessionId, otp, name);
    if (!isSiteUserLoggedIn()) {
      throw new Error("Authentication failed. Please try again.");
    }
    setHasCustomerAuth(true);
  };

  const submitVisitOrLead = async () => {
    const canBookSiteVisit = visitTargets.some((t) => Boolean(t.projectId));
    if (!canBookSiteVisit) {
      await submitLead({
        name,
        phone,
        projectInterested: projectName,
        location: projectLocation || "Website",
      });

      return;
    }

    if (!isSiteUserLoggedIn()) {
      throw new Error("Authentication required for booking");
    }

    if (visitTargets.length > 1) {
      await bookSiteVisitsBatch(
        visitTargets.map((p) => ({
          projectId: p.projectId,
          projectName: p.projectName,
          location: p.projectLocation || projectLocation,
        })),
        date,
        time,
      );
      return;
    }

    const single = visitTargets[0];
    await bookSiteVisit({
      projectId: single.projectId,
      projectName: single.projectName,
      location: single.projectLocation || projectLocation,
      date,
      time,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const validLoggedInCustomer = isSiteUserLoggedIn();

      if (!validLoggedInCustomer && isOtpBypassEnabled()) {
        if (!projectId) {
          await submitLead({
            name,
            phone,
            projectInterested: projectName,
            location: projectLocation || "Website",
          });
        } else {
          await createPublicLead(
            {
              name: name.trim(),
              phone,
              source: "Site Visit",
              projectInterested: projectName,
              note: [
                "Site visit request (OTP bypass)",
                `Preferred date: ${date}`,
                `Preferred time: ${time}`,
                projectId ? `Project id: ${projectId}` : "",
              ]
                .filter(Boolean)
                .join("\n"),
            },
            { trackLead: false },
          );
          fireScheduleMeta();
        }
        redirectToThankYou();
        return;
      }

      if (!validLoggedInCustomer) {
        await ensureOtp();
        return;
      }

      await submitVisitOrLead();
      fireScheduleMeta();
      redirectToThankYou();
    } catch (error: unknown) {
      console.error("Submit Error:", error);
      setErrors({ form: getErrorMessage(error, "Failed to submit. Please try again.") });
    } finally {
      setLoading(false);
    }
  };

  const modalContent = (
    <div className={MODAL_PORTAL_ROOT}>
      <div className="absolute inset-0 bg-foreground/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`liquid-glass-panel ${MODAL_PORTAL_PANEL}`}>
        <div className={MODAL_PORTAL_HEADER}>
          <div>
            <h3 className="font-display text-lg font-bold text-foreground">
              {visitTargets.length > 1 ? `Book ${visitTargets.length} Site Visits` : "Book Site Visit"}
            </h3>
            <p className="text-sm text-muted-foreground font-body mt-0.5">
              {visitTargets.length > 1
                ? visitTargets.map((p) => p.projectName).join(" · ")
                : projectName}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-muted transition-colors">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <div className={MODAL_PORTAL_BODY}>
          {!hasCustomerAuth && step === "form" && projectId && (
            <div className="mb-4 rounded-xl border border-primary/15 bg-primary/5 p-4">
              <h4 className="font-semibold text-foreground">Login required for site visit booking</h4>
              <p className="mt-1 text-sm text-muted-foreground">Use the user login page or continue with OTP when you submit this form.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`)}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  Go to Login Page
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!/^\d{10}$/.test(phone)) {
                      setErrors((currentErrors) => ({ ...currentErrors, phone: "Enter phone number first to request OTP" }));
                      return;
                    }

                    setLoading(true);
                    setErrors({});
                    try {
                      await ensureOtp();
                    } catch (error) {
                      console.error(error);
                      setErrors({ form: getErrorMessage(error, "Unable to request OTP. Please try again.") });
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="rounded-xl border px-4 py-2 text-sm font-semibold text-foreground"
                >
                  Continue with OTP
                </button>
              </div>
            </div>
          )}
          {step === "form" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errors.form && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                  <p className="text-xs text-destructive">{errors.form}</p>
                </div>
              )}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-foreground font-body mb-1.5">
                  <User className="h-4 w-4 text-primary" /> Full Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-4 py-3 rounded-xl border bg-background text-foreground text-sm font-body"
                />
                {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-foreground font-body mb-1.5">
                  <Phone className="h-4 w-4 text-primary" /> Phone Number
                </label>
                <div className="flex gap-2">
                  <span className="px-3 py-3 rounded-xl border bg-muted text-sm">+91</span>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="10-digit number"
                    maxLength={10}
                    className="flex-1 px-4 py-3 rounded-xl border bg-background text-foreground text-sm"
                  />
                </div>
                {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground font-body mb-1.5">
                    <Calendar className="h-4 w-4 text-primary" /> Date
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const el = dateInputRef.current;
                      if (el?.showPicker) {
                        el.showPicker();
                      } else {
                        el?.focus();
                        el?.click();
                      }
                    }}
                    className="flex w-full items-center justify-between rounded-xl border bg-background px-4 py-3 text-left text-sm text-foreground"
                  >
                    <span className={date ? "" : "text-muted-foreground"}>
                      {date
                        ? new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "Tap to pick date"}
                    </span>
                    <Calendar className="h-4 w-4 shrink-0 text-primary" />
                  </button>
                  <input
                    ref={dateInputRef}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    onInput={(e) => setDate((e.target as HTMLInputElement).value)}
                    min={todayDate}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden
                  />
                  {errors.date && <p className="text-xs text-destructive mt-1">{errors.date}</p>}
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground font-body mb-1.5">
                    <Clock className="h-4 w-4 text-primary" /> Time
                  </label>
                  <select
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border bg-background text-foreground text-sm"
                  >
                    <option value="">Select time</option>
                    <option value="10:00">10:00 AM</option>
                    <option value="10:30">10:30 AM</option>
                    <option value="11:00">11:00 AM</option>
                    <option value="11:30">11:30 AM</option>
                    <option value="12:00">12:00 PM</option>
                    <option value="12:30">12:30 PM</option>
                    <option value="13:00">1:00 PM</option>
                    <option value="13:30">1:30 PM</option>
                    <option value="14:00">2:00 PM</option>
                    <option value="14:30">2:30 PM</option>
                    <option value="15:00">3:00 PM</option>
                    <option value="15:30">3:30 PM</option>
                    <option value="16:00">4:00 PM</option>
                    <option value="16:30">4:30 PM</option>
                    <option value="17:00">5:00 PM</option>
                    <option value="17:30">5:30 PM</option>
                    <option value="18:00">6:00 PM</option>
                  </select>
                  {errors.time && <p className="text-xs text-destructive mt-1">{errors.time}</p>}
                </div>
              </div>
              {!hasCustomerAuth ? (
                <DataConsentField
                  id="book-visit-consent"
                  checked={dataConsent}
                  onCheckedChange={setDataConsent}
                  error={errors.consent}
                />
              ) : null}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                ) : hasCustomerAuth ? (
                  projectId ? (
                    "Book Visit"
                  ) : (
                    "Submit Request"
                  )
                ) : isOtpBypassEnabled() ? (
                  projectId ? (
                    "Submit visit request"
                  ) : (
                    "Submit Request"
                  )
                ) : (
                  "Continue with OTP"
                )}
              </button>
            </form>
          )}

          {step === "otp" && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-muted/40 border">
                <p className="text-sm text-foreground font-body font-medium">Verify OTP to continue</p>
                <p className="text-xs text-muted-foreground mt-1">We’ll use this to confirm your booking.</p>
              </div>

              {errors.otp && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                  <p className="text-xs text-destructive">{errors.otp}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-foreground font-body mb-1.5">OTP</label>
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6-digit OTP"
                  maxLength={6}
                  className="w-full px-4 py-3 rounded-xl border bg-background text-foreground text-sm font-body"
                />
              </div>

              <button
                onClick={async () => {
                  setLoading(true);
                  setErrors({});

                  // Step 1: verify OTP
                  try {
                    await verifyAndLogin();
                  } catch (otpErr) {
                    console.error("OTP verify:", otpErr);
                    setErrors({ otp: otpErr instanceof Error ? otpErr.message : "Verification failed. Please try again." });
                    setLoading(false);
                    return;
                  }

                  // Step 2: submit booking / lead
                  try {
                    await submitVisitOrLead();
                    fireScheduleMeta();
                    redirectToThankYou();
                  } catch (bookingErr) {
                    console.error("Booking submit:", bookingErr);
                    setErrors({ otp: getErrorMessage(bookingErr, "Booking failed. Please try again.") });
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Verify & Continue"}
              </button>

              <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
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
                    onClick={handleResendOtp}
                    className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" /> Resend OTP
                  </button>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(modalContent, document.body);
}

