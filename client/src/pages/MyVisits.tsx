import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import SiteVisitsMap from "@/components/SiteVisitsMap";
import { getAuthChangeEventName, isSiteUserLoggedIn } from "@/services/authService";
import { applySeo } from "@/lib/seo";

export default function MyVisits() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    applySeo({
      title: "My Site Visits | Propz Realty",
      description: "Track your scheduled and completed site visits in one place.",
      canonicalUrl: "https://propzrealty.in/my-visits",
      robots: "noindex, nofollow",
    });
  }, []);

  useEffect(() => {
    const syncAuth = () => setIsLoggedIn(isSiteUserLoggedIn());

    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener(getAuthChangeEventName(), syncAuth);

    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener(getAuthChangeEventName(), syncAuth);
    };
  }, []);

  if (!isLoggedIn) {
    return (
      <AppPageShell variant="plain" className="pt-16">
        <main className="container py-20 text-center">
          <div className="surface-flat mx-auto max-w-lg px-8 py-10">
            <h1 className="mb-4 font-display text-2xl font-bold text-foreground">My Site Visits</h1>
            <p className="mx-auto mb-8 max-w-md text-muted-foreground font-body">
              Please log in to view your booked site visits.
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row sm:gap-4">
              <Link
                to="/login?redirect=%2Fmy-visits"
                className="focus-ring rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 font-body"
              >
                Login / Register
              </Link>
              <Link
                to="/projects"
                className="focus-ring rounded-xl border border-border/70 bg-background/70 px-6 py-3 text-sm font-semibold text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-muted/80 font-body"
              >
                Browse Projects
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </AppPageShell>
    );
  }

  return (
    <AppPageShell variant="plain" className="flex flex-col">
      <main className="container flex-1 py-8 pb-28 md:py-12 md:pb-12">
        <SiteVisitsMap />
      </main>
      <SiteFooter />
      <BottomNav />
    </AppPageShell>
  );
}

