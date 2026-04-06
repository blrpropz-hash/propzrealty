import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Loader2, Lock, Phone, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { requestOtp, verifyOtp } from "@/services/otpService";

const getErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string; errors?: string[] } } }).response;
    const details = response?.data?.errors?.[0];
    return details || response?.data?.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

/** Indian mobile: 10 digits, starts with 6–9 */
function isValidIndianMobile(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits);
}

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = useMemo(() => searchParams.get("redirect") || "/my-visits", [searchParams]);

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const [name, setName] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [otpValue, setOtpValue] = useState("");

  const goNext = () => navigate(redirectPath);

  const resetToPhone = () => {
    setStep("phone");
    setOtpSessionId(null);
    setOtpValue("");
    setError("");
    setInfo("");
  };

  const handleSendOtp = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setInfo("");

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!isValidIndianMobile(phoneDigits)) {
      setError("Enter a valid 10-digit Indian mobile number (starts with 6–9).");
      return;
    }

    setLoading(true);
    try {
      const response = await requestOtp(phoneDigits);
      setOtpSessionId(response.sessionId);
      setStep("otp");
      setOtpValue("");
      if (response.devOtp) {
        setInfo(`Development mode: enter OTP ${response.devOtp} (SMS not sent to device).`);
      } else {
        setInfo(`We sent a 6-digit code to +91 ${phoneDigits.slice(0, 5)} ${phoneDigits.slice(5)}. Enter it below.`);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not send OTP. Check the number and try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event: FormEvent) => {
    event.preventDefault();
    if (!otpSessionId) {
      setError("Session expired. Request a new OTP.");
      return;
    }
    if (!/^\d{6}$/.test(otpValue)) {
      setError("Enter the 6-digit code from SMS.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await verifyOtp(otpSessionId, otpValue, name.trim());
      goNext();
    } catch (err) {
      setError(getErrorMessage(err, "Invalid or expired OTP. Request a new code."));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!isValidIndianMobile(phoneDigits) || name.trim().length < 2) {
      resetToPhone();
      return;
    }
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const response = await requestOtp(phoneDigits);
      setOtpSessionId(response.sessionId);
      setOtpValue("");
      if (response.devOtp) {
        setInfo(`New dev OTP: ${response.devOtp}`);
      } else {
        setInfo("A new code was sent to your phone.");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not resend OTP."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppPageShell className="flex flex-col">
      <Navbar />
      <main className="flex-1 px-4 py-8 pb-28 md:py-14 md:pb-16">
        <div className="container mx-auto max-w-lg">
          <div className="mb-8 text-center md:mb-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
              <ShieldCheck className="h-7 w-7 text-primary" strokeWidth={1.75} />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">Sign in to Propz</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground md:text-base">
              Mobile verification is required — we’ll send a one-time code by SMS. No password, no shortcuts.
            </p>
          </div>

          <Card className="overflow-hidden border-border/60 shadow-card">
            <CardHeader className="space-y-1 border-b border-border/40 bg-muted/20 pb-4 pt-6">
              <CardTitle className="text-xl md:text-2xl">
                {step === "phone" ? "Your details" : "Enter OTP"}
              </CardTitle>
              <CardDescription>
                {step === "phone"
                  ? "Use the number registered on your bank / UPI for smoother site visits later."
                  : `Code sent to +91 ${phoneDigits.replace(/(\d{5})(\d{5})/, "$1 $2")}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-6">
              {error ? (
                <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
                  {error}
                </div>
              ) : null}
              {info ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">{info}</div>
              ) : null}

              {step === "phone" ? (
                <form onSubmit={handleSendOtp} className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="login-name" className="text-sm font-medium text-foreground">
                      Full name
                    </label>
                    <Input
                      id="login-name"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="As per your ID"
                      className="h-12 rounded-xl text-base"
                      required
                      minLength={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="login-phone" className="text-sm font-medium text-foreground">
                      Mobile number
                    </label>
                    <div className="flex h-12 overflow-hidden rounded-xl border border-input bg-background ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                      <span className="flex shrink-0 items-center border-r border-input bg-muted/50 px-3 text-sm font-semibold text-muted-foreground">
                        +91
                      </span>
                      <Input
                        id="login-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        value={phoneDigits}
                        onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        placeholder="98765 43210"
                        className="h-12 min-w-0 flex-1 border-0 bg-transparent px-3 text-base shadow-none focus-visible:ring-0"
                        required
                        maxLength={10}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">10 digits, starting with 6, 7, 8, or 9.</p>
                  </div>
                  <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl text-base font-semibold" size="lg">
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Phone className="h-5 w-5" />}
                    <span className="ml-2">Send OTP</span>
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground">6-digit OTP</label>
                    <div className="flex justify-center">
                      <InputOTP maxLength={6} value={otpValue} onChange={(v) => setOtpValue(v.replace(/\D/g, "").slice(0, 6))}>
                        <InputOTPGroup className="gap-1.5 sm:gap-2">
                          <InputOTPSlot index={0} className="h-12 w-10 rounded-lg text-lg sm:h-14 sm:w-11" />
                          <InputOTPSlot index={1} className="h-12 w-10 rounded-lg text-lg sm:h-14 sm:w-11" />
                          <InputOTPSlot index={2} className="h-12 w-10 rounded-lg text-lg sm:h-14 sm:w-11" />
                          <InputOTPSlot index={3} className="h-12 w-10 rounded-lg text-lg sm:h-14 sm:w-11" />
                          <InputOTPSlot index={4} className="h-12 w-10 rounded-lg text-lg sm:h-14 sm:w-11" />
                          <InputOTPSlot index={5} className="h-12 w-10 rounded-lg text-lg sm:h-14 sm:w-11" />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    disabled={loading || otpValue.length !== 6}
                    className="h-12 w-full rounded-xl text-base font-semibold"
                    size="lg"
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-5 w-5" />}
                    <span className="ml-2">Verify & continue</span>
                  </Button>
                  <div className="flex flex-col gap-3 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => void handleResend()}
                      disabled={loading}
                      className="text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50"
                    >
                      Resend OTP
                    </button>
                    <button
                      type="button"
                      onClick={resetToPhone}
                      className="inline-flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Change number
                    </button>
                  </div>
                </form>
              )}

              <div className="rounded-xl border border-border/50 bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground/90">Why only mobile OTP?</p>
                <p className="mt-1">
                  It confirms you own the number we use for site visits, callbacks, and your shortlist — and blocks fake sign-ups.
                </p>
              </div>

              <p className="text-center text-sm text-muted-foreground">
                After login you’ll return to:{" "}
                <span className="font-mono text-xs text-foreground/80 break-all">{redirectPath}</span>
              </p>

              <p className="text-center text-sm">
                <Link to="/projects" className="font-medium text-primary hover:underline">
                  Browse projects without signing in →
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <SiteFooter />
      <BottomNav />
    </AppPageShell>
  );
}
