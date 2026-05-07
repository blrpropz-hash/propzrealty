import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Loader2, Lock, UserPlus, LogIn, RotateCcw } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { loginWithPassword } from "@/services/authService";
import { requestOtp, verifyOtp } from "@/services/otpService";
import { applySeo } from "@/lib/seo";

type Mode = "login" | "signup";
type SignupStep = "form" | "otp";

const RESEND_COOLDOWN_SECONDS = 30;

const getErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const r = (error as { response?: { data?: { message?: string; errors?: string[] } } }).response;
    return r?.data?.errors?.[0] || r?.data?.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

const isValidPhone = (d: string) => /^[6-9]\d{9}$/.test(d);

const USERNAME_RE = /^[a-z0-9_]{3,32}$/;

function PasswordInput({ id, value, onChange, placeholder, autoComplete }: {
  id: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? "Enter password"}
        className="h-12 rounded-xl pr-11 text-base"
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setShow(s => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = useMemo(() => searchParams.get("redirect") || "/my-visits", [searchParams]);

  const [mode, setMode] = useState<Mode>("login");

  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [signupStep, setSignupStep] = useState<SignupStep>("form");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [otpValue, setOtpValue] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    applySeo({
      title: "Login | Propz Realty",
      description: "Sign in securely to manage visits, shortlist projects, and continue your property journey.",
      canonicalUrl: "https://propzrealty.in/login",
    });

    let robots = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = "noindex, nofollow";
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notFoundId, setNotFoundId] = useState("");

  const startResendCountdown = () => {
    setResendCountdown(RESEND_COOLDOWN_SECONDS);
    if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    resendTimerRef.current = setInterval(() => {
      setResendCountdown((prev) => {
        if (prev <= 1) {
          if (resendTimerRef.current) clearInterval(resendTimerRef.current);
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

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setNotFoundId("");
    setPassword("");
    setConfirmPassword("");
    setSignupStep("form");
    setOtpSessionId(null);
    setOtpValue("");
    setResendCountdown(0);
    if (next === "login") {
      setUsername("");
      setName("");
      setPhoneDigits("");
    } else {
      setLoginIdentifier("");
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotFoundId("");

    const id = loginIdentifier.trim();
    if (!id) {
      setError("Enter your username or mobile number.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      await loginWithPassword(id, password);
      navigate(redirectPath);
    } catch (err) {
      const msg = getErrorMessage(err, "Login failed. Please check your details.");
      if (msg.toLowerCase().includes("no account") || msg.toLowerCase().includes("sign up")) {
        setNotFoundId(id);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const validateSignupForm = () => {
    const u = username.trim().toLowerCase();
    if (!USERNAME_RE.test(u)) {
      setError("Username must be 3–32 characters: lowercase letters, numbers, and underscores only.");
      return false;
    }
    if (name.trim().length < 2) {
      setError("Enter your full name (at least 2 characters).");
      return false;
    }
    if (!isValidPhone(phoneDigits)) {
      setError("Enter a valid 10-digit mobile number starting with 6–9.");
      return false;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return false;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return false;
    }
    return true;
  };

  const handleSignupSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validateSignupForm()) return;

    setLoading(true);
    try {
      const { sessionId } = await requestOtp(phoneDigits);
      setOtpSessionId(sessionId);
      setOtpValue("");
      setSignupStep("otp");
      startResendCountdown();
    } catch (err) {
      setError(getErrorMessage(err, "Could not send SMS. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleSignupVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!otpSessionId) {
      setError("OTP session expired. Go back and request a new code.");
      return;
    }
    const u = username.trim().toLowerCase();
    if (!/^\d{6}$/.test(otpValue)) {
      setError("Enter the 6-digit code from SMS.");
      return;
    }

    setLoading(true);
    try {
      await verifyOtp(otpSessionId, otpValue, name.trim(), "signup", password, u);
      navigate(redirectPath);
    } catch (err) {
      setError(getErrorMessage(err, "Verification failed. Check the code and try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleResendSignupOtp = async () => {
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

  return (
    <AppPageShell className="flex flex-col">
      <main className="flex-1 px-4 py-8 pb-28 md:py-14 md:pb-16">
        <div className="container mx-auto max-w-lg">

          <div className="mb-8 text-center md:mb-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
              {mode === "login"
                ? <LogIn className="h-7 w-7 text-primary" strokeWidth={1.75} />
                : <UserPlus className="h-7 w-7 text-primary" strokeWidth={1.75} />}
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {mode === "login"
                ? "Sign in with your username or mobile — no OTP for returning users."
                : "We send one SMS to verify your mobile. Then use your username and password next time."}
            </p>
          </div>

          <div className="mb-5 flex overflow-hidden rounded-2xl border border-border/60 bg-muted/30 p-1">
            {(["login", "signup"] as Mode[]).map(m => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  mode === m
                    ? "bg-background text-foreground shadow-sm ring-1 ring-border/40"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                {m === "login" ? "Login" : "Sign Up"}
              </button>
            ))}
          </div>

          <Card className="overflow-hidden border-border/60 shadow-card">
            <CardHeader className="space-y-1 border-b border-border/40 bg-muted/20 pb-4 pt-6">
              <CardTitle className="text-xl md:text-2xl">
                {mode === "login" ? "Login" : signupStep === "form" ? "Sign up" : "Verify mobile"}
              </CardTitle>
              <CardDescription>
                {mode === "login"
                  ? "Use the username or phone you registered with."
                  : signupStep === "form"
                    ? "Fill in your details, then request an SMS code to verify this number."
                    : `Enter the code sent to +91 ${phoneDigits.slice(0, 5)} ${phoneDigits.slice(5)}.`}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 pt-6">

              {error && (
                <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
                  {error}
                  {notFoundId && (
                    <button
                      type="button"
                      onClick={() => { switchMode("signup"); setLoginIdentifier(""); }}
                      className="mt-2 block font-semibold underline underline-offset-2"
                    >
                      Create an account →
                    </button>
                  )}
                </div>
              )}

              {mode === "login" && (
                <form onSubmit={handleLogin} className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="login-id" className="text-sm font-medium text-foreground">Username or mobile</label>
                    <Input
                      id="login-id"
                      type="text"
                      autoComplete="username"
                      value={loginIdentifier}
                      onChange={e => setLoginIdentifier(e.target.value)}
                      placeholder="e.g. priya_sharma or 9876543210"
                      className="h-12 rounded-xl text-base"
                    />
                    <p className="text-xs text-muted-foreground">Admins can also sign in with email here.</p>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="login-pass" className="text-sm font-medium text-foreground">Password</label>
                    <PasswordInput
                      id="login-pass"
                      value={password}
                      onChange={setPassword}
                      placeholder="Your password"
                      autoComplete="current-password"
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl text-base font-semibold" size="lg">
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}
                    <span className="ml-2">Login</span>
                  </Button>

                  <p className="text-center text-sm text-muted-foreground">
                    New here?{" "}
                    <button type="button" onClick={() => switchMode("signup")} className="font-medium text-primary hover:underline">
                      Create an account
                    </button>
                  </p>
                </form>
              )}

              {mode === "signup" && signupStep === "form" && (
                <form onSubmit={handleSignupSendOtp} className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="signup-user" className="text-sm font-medium text-foreground">Username</label>
                    <Input
                      id="signup-user"
                      autoComplete="username"
                      value={username}
                      onChange={e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 32))}
                      placeholder="e.g. priya_sharma"
                      className="h-12 rounded-xl font-mono text-base"
                    />
                    <p className="text-xs text-muted-foreground">3–32 characters: lowercase letters, numbers, underscores only.</p>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="signup-name" className="text-sm font-medium text-foreground">Full name</label>
                    <Input
                      id="signup-name"
                      autoComplete="name"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="As per your ID"
                      className="h-12 rounded-xl text-base"
                      minLength={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="signup-phone" className="text-sm font-medium text-foreground">Mobile number</label>
                    <div className="flex h-12 overflow-hidden rounded-xl border border-input bg-background ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                      <span className="flex shrink-0 items-center border-r border-input bg-muted/50 px-3 text-sm font-semibold text-muted-foreground">+91</span>
                      <Input
                        id="signup-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        value={phoneDigits}
                        onChange={e => setPhoneDigits(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        placeholder="98765 43210"
                        className="h-12 min-w-0 flex-1 border-0 bg-transparent px-3 text-base shadow-none focus-visible:ring-0"
                        maxLength={10}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="signup-pass" className="text-sm font-medium text-foreground">Password</label>
                    <PasswordInput
                      id="signup-pass"
                      value={password}
                      onChange={setPassword}
                      placeholder="Min 6 characters"
                      autoComplete="new-password"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="signup-pass2" className="text-sm font-medium text-foreground">Confirm password</label>
                    <PasswordInput
                      id="signup-pass2"
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      placeholder="Repeat your password"
                      autoComplete="new-password"
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl text-base font-semibold" size="lg">
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-5 w-5" />}
                    <span className="ml-2">Send verification code</span>
                  </Button>

                  <p className="text-center text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <button type="button" onClick={() => switchMode("login")} className="font-medium text-primary hover:underline">
                      Login instead
                    </button>
                  </p>
                </form>
              )}

              {mode === "signup" && signupStep === "otp" && (
                <form onSubmit={handleSignupVerifyOtp} className="space-y-5">
                  <div className="rounded-xl border border-border/50 bg-muted/30 p-4 text-sm text-muted-foreground">
                    <p className="font-medium text-foreground">Check your SMS</p>
                    <p className="mt-1">We sent a 6-digit code to verify +91 {phoneDigits}. Standard SMS rates may apply.</p>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="signup-otp" className="text-sm font-medium text-foreground">One-time password</label>
                    <Input
                      id="signup-otp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otpValue}
                      onChange={e => setOtpValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="6-digit code"
                      maxLength={6}
                      className="h-12 rounded-xl text-center font-mono text-lg tracking-[0.35em]"
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl text-base font-semibold" size="lg">
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-5 w-5" />}
                    <span className="ml-2">Verify and create account</span>
                  </Button>

                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <button
                      type="button"
                      onClick={() => { setSignupStep("form"); setOtpSessionId(null); setOtpValue(""); setError(""); }}
                      className="font-medium underline underline-offset-2 hover:text-foreground"
                    >
                      Edit details
                    </button>
                    {resendCountdown > 0 ? (
                      <span>Resend in {resendCountdown}s</span>
                    ) : (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleResendSignupOtp}
                        className="inline-flex items-center gap-1 font-medium underline underline-offset-2 hover:text-foreground disabled:opacity-50"
                      >
                        <RotateCcw className="h-4 w-4" /> Resend code
                      </button>
                    )}
                  </div>

                  <p className="text-center text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <button type="button" onClick={() => switchMode("login")} className="font-medium text-primary hover:underline">
                      Login instead
                    </button>
                  </p>
                </form>
              )}

              <div className="rounded-xl border border-border/50 bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground/90">
                  {mode === "login" ? "Forgot your password?" : "Why SMS?"}
                </p>
                <p className="mt-1">
                  {mode === "login"
                    ? "Contact support to reset your password."
                    : "Your number is verified once by SMS. After that you sign in with username and password only — no email required."}
                </p>
              </div>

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
