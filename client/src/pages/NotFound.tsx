import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Home } from "lucide-react";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <AppPageShell className="flex min-h-screen flex-col px-4">
      <div className="flex flex-1 flex-col items-center justify-center py-12">
        <div className="glass-panel max-w-md px-10 py-12 text-center shadow-glass animate-scale-in">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">404</p>
          <h1 className="heading-page mt-3 text-3xl font-bold md:text-4xl">Page not found</h1>
          <p className="mt-3 text-muted-foreground font-body">
            The page you are looking for does not exist or has been moved.
          </p>
          <Link
            to="/"
            className="focus-ring mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
      <SiteFooter className="w-full shrink-0" />
    </AppPageShell>
  );
};

export default NotFound;
