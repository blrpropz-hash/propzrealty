import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { applySeo } from "@/lib/seo";
import { consumeSiteVisitBookingMarker } from "@/lib/siteVisitThankYou";

type ThankYouLocationState = {
  projectName?: string;
} | null;

export default function ThankYou() {
  const location = useLocation();
  const state = (location.state as ThankYouLocationState) || null;
  const [confirmedBooking, setConfirmedBooking] = useState(false);

  useEffect(() => {
    applySeo({
      title: "Thank you | Propz Realty",
      description: "Your site visit request was received. Our team will contact you shortly.",
      canonicalUrl: "https://propzrealty.in/thank-you",
    });
  }, []);

  useEffect(() => {
    setConfirmedBooking(consumeSiteVisitBookingMarker());
  }, []);

  const projectName = state?.projectName?.trim() || "";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="container flex flex-1 flex-col items-center justify-center py-12 md:py-16">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-border/60 bg-card p-8 text-center shadow-card">
          {confirmedBooking ? (
            <>
              <CheckCircle className="mx-auto mb-4 h-16 w-16 text-primary" aria-hidden />
              <h1 className="font-display text-2xl font-bold text-foreground">Visit booked</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                We&apos;ll contact you shortly to confirm your visit.
                {projectName ? (
                  <>
                    {" "}
                    <span className="font-medium text-foreground">{projectName}</span>
                  </>
                ) : null}
              </p>
            </>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold text-foreground">Thank you</h1>
              <p className="mt-3 text-sm text-muted-foreground">
                This page opens after a successful site visit booking. If you landed here directly, continue browsing
                projects below.
              </p>
            </>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/projects"
              className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Browse projects
            </Link>
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted/50"
            >
              Home
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter className="mt-auto" />
    </div>
  );
}
