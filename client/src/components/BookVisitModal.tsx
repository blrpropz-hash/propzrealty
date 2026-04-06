import { useState, useEffect } from "react";
import { X, Calendar, Clock, User, Phone, CheckCircle, Loader2 } from "lucide-react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { getAuthChangeEventName, getAuthToken, getStoredUser } from "@/services/authService";
import { submitLead } from "@/services/leadService";
import { createPublicLead } from "@/services/publicLeadService";
import { isOtpBypassEnabled } from "@/lib/featureFlags";
import { getApiBaseUrl } from "@/lib/apiBase";
import { requestOtp, verifyOtp } from "@/services/otpService";

interface BookVisitModalProps {
  projectName: string;
  projectId?: string;
  projectLocation?: string;
  onClose: () => void;
}

type Step = "form" | "otp" | "success";

export default function BookVisitModal({ projectName, projectId, projectLocation, onClose }: BookVisitModalProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [otp, setOtp] = useState("");
  const [token, setToken] = useState(getAuthToken());
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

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
      const authToken = getAuthToken();
      const user = getStoredUser();
      const isEligibleUser = Boolean(authToken && user && user.role !== "admin");

      setToken(isEligibleUser ? authToken : null);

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
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Get today's date in YYYY-MM-DD format for min attribute
  const todayDate = new Date().toISOString().split("T")[0];

  const ensureOtp = async () => {
    if (token) return;
    const { sessionId, devOtp } = await requestOtp(phone);
    setOtpSessionId(sessionId);
    setStep("otp");
    if (devOtp) {
      // Convenience for dummy OTP mode (until Twilio is added)
      setOtp(devOtp);
    }
  };

  const verifyAndLogin = async () => {
    if (!otpSessionId) {
      setErrors({ otp: "Please request OTP again." });
      throw new Error("OTP session missing");
    }
    const result = await verifyOtp(otpSessionId, otp, name);
    if (result.token) {
      setToken(result.token);
      return result.token as string;
    }

    throw new Error("Authentication failed");
  };

  const submitVisitOrLead = async (authToken?: string | null) => {
    if (!projectId) {
      await submitLead({
        name,
        phone,
        projectInterested: projectName,
        location: projectLocation || "Website",
      });

      return;
    }

    if (!authToken) {
      throw new Error("Authentication required for booking");
    }

    await axios.post(
      `${getApiBaseUrl()}/api/site-visits`,
      { projectId, projectName, location: projectLocation, date, time },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const authToken = getAuthToken();
      const storedUser = getStoredUser();
      const validUserToken = authToken && storedUser?.role !== "admin" ? authToken : null;

      if (!validUserToken && isOtpBypassEnabled()) {
        if (!projectId) {
          await submitLead({
            name,
            phone,
            projectInterested: projectName,
            location: projectLocation || "Website",
          });
        } else {
          await createPublicLead({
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
          });
        }
        setStep("success");
        return;
      }

      if (!validUserToken) {
        await ensureOtp();
        return;
      }

      await submitVisitOrLead(validUserToken);
      setStep("success");
    } catch (error: unknown) {
      console.error("Submit Error:", error);
      setErrors({ form: getErrorMessage(error, "Failed to submit. Please try again.") });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-hero w-full max-w-md overflow-hidden animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h3 className="font-display text-lg font-bold text-foreground">Book Site Visit</h3>
            <p className="text-sm text-muted-foreground font-body mt-0.5">{projectName}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-muted transition-colors">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <div className="p-5">
          {!token && step === "form" && projectId && (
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
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    min={todayDate}
                    className="w-full px-4 py-3 rounded-xl border bg-background text-foreground text-sm"
                  />
                  {errors.date && <p className="text-xs text-destructive mt-1">{errors.date}</p>}
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground font-body mb-1.5">
                    <Clock className="h-4 w-4 text-primary" /> Time
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border bg-background text-foreground text-sm"
                  />
                  {errors.time && <p className="text-xs text-destructive mt-1">{errors.time}</p>}
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                ) : token ? (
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
                  try {
                    const verifiedToken = await verifyAndLogin();
                    await submitVisitOrLead(verifiedToken);
                    setStep("success");
                  } catch (e) {
                    console.error(e);
                    setErrors({ otp: getErrorMessage(e, "Invalid OTP. Please try again.") });
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Verify & Continue"}
              </button>
            </div>
          )}

          {step === "success" && (
            <div className="text-center py-6">
              <CheckCircle className="h-16 w-16 text-primary mx-auto mb-4" />
              <h4 className="font-display text-xl font-bold text-foreground">Visit Booked!</h4>
              <p className="text-sm text-muted-foreground mt-2">
                We'll contact you shortly to confirm your visit.
              </p>
              <button onClick={onClose} className="mt-6 px-8 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm">
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

