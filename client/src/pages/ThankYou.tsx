import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { consumeSiteVisitBookingMarker } from "@/lib/siteVisitThankYou";
import { useStaticPage } from "@/hooks/useStaticPage";

type ThankYouLocationState = {
  projectName?: string;
} | null;

export default function ThankYou() {
  const location = useLocation();
  const state = (location.state as ThankYouLocationState) || null;
  const [confirmedBooking, setConfirmedBooking] = useState(false);
  const { content, loading, isDraftPreview } = useStaticPage("thank-you");

  useEffect(() => {
    setConfirmedBooking(consumeSiteVisitBookingMarker());
  }, []);

  const projectName = state?.projectName?.trim() || "";

  if (loading || !content) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  const title = confirmedBooking ? content.bookingTitle || content.title : content.title;
  const subtitle = confirmedBooking
    ? content.bookingSubtitle || content.subtitle
    : content.subtitle;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {isDraftPreview ? (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900">
          Draft preview — not published
        </div>
      ) : null}
      <main className="container flex flex-1 flex-col items-center justify-center py-12 md:py-16">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-border/60 bg-card p-8 text-center shadow-card">
          {confirmedBooking ? (
            <>
              <CheckCircle className="mx-auto mb-4 h-16 w-16 text-primary" aria-hidden />
              <h1 className="font-display text-2xl font-bold text-foreground">{title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {subtitle}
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
              <h1 className="font-display text-2xl font-bold text-foreground">{title}</h1>
              <p className="mt-3 text-sm text-muted-foreground">{subtitle}</p>
            </>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to={content.ctaLink || "/projects"}
              className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {content.ctaText || "Browse projects"}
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
