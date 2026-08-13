import { useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LogIn } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import OtpAuthForm from "@/components/auth/OtpAuthForm";
import { applySeo } from "@/lib/seo";
import { isSiteUserLoggedIn } from "@/services/authService";

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = useMemo(() => searchParams.get("redirect") || "/my-visits", [searchParams]);

  useEffect(() => {
    applySeo({
      title: "Login | Propz Realty",
      description: "Sign in with your name and mobile OTP to manage visits, shortlist projects, and continue your property journey.",
      canonicalUrl: "https://propzrealty.in/login",
      robots: "noindex, nofollow",
    });
  }, []);

  useEffect(() => {
    if (isSiteUserLoggedIn()) {
      navigate(redirectPath, { replace: true });
    }
  }, [navigate, redirectPath]);

  return (
    <AppPageShell className="flex flex-col">
      <main className="flex-1 px-4 py-8 pb-28 md:py-14 md:pb-16">
        <div className="container mx-auto max-w-lg">
          <div className="mb-8 text-center md:mb-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
              <LogIn className="h-7 w-7 text-primary" strokeWidth={1.75} />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              Login with OTP
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Enter your name and mobile number — we will send a one-time code to sign you in.
            </p>
          </div>

          <Card className="overflow-hidden border-border/60 shadow-card">
            <CardHeader className="space-y-1 border-b border-border/40 bg-muted/20 pb-4 pt-6">
              <CardTitle className="text-xl md:text-2xl">Verify your mobile</CardTitle>
              <CardDescription>
                One OTP signs you in for this browser. You will not need to verify again until you log out.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 pt-6">
              <OtpAuthForm
                idPrefix="login-page"
                onSuccess={() => navigate(redirectPath)}
              />

              <div className="rounded-xl border border-border/50 bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground/90">OTP-only sign in</p>
                <p className="mt-1">
                  Sign in once with a one-time SMS code. Brochures, shortlist, compare, and visits stay unlocked while you remain signed in.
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
