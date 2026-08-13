import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Home } from "lucide-react";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { useStaticPage } from "@/hooks/useStaticPage";

const NotFound = () => {
  const location = useLocation();
  const { content, loading, isDraftPreview } = useStaticPage("not-found");

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  if (loading || !content) {
    return (
      <AppPageShell className="flex min-h-screen flex-col items-center justify-center px-4">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </AppPageShell>
    );
  }

  return (
    <AppPageShell className="flex min-h-screen flex-col px-4">
      {isDraftPreview ? (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900">
          Draft preview — not published
        </div>
      ) : null}
      <div className="flex flex-1 flex-col items-center justify-center py-12">
        <div className="glass-panel max-w-md px-10 py-12 text-center shadow-glass animate-scale-in">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            {content.eyebrow || "404"}
          </p>
          <h1 className="heading-page mt-3 text-3xl font-bold md:text-4xl">{content.title}</h1>
          <p className="mt-3 text-muted-foreground font-body">{content.subtitle}</p>
          <Link
            to={content.ctaLink || "/"}
            className="focus-ring mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90"
          >
            <Home className="h-4 w-4" />
            {content.ctaText || "Back to Home"}
          </Link>
        </div>
      </div>
      <SiteFooter className="w-full shrink-0" />
    </AppPageShell>
  );
};

export default NotFound;
