import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import PropzLogo from "@/assets/propz-logo.png";
import { trackCta } from "@/lib/ctaTracker";

const explore = [
  { label: "Home", to: "/" },
  { label: "Projects", to: "/projects" },
  { label: "Compare", to: "/compare" },
  { label: "Shortlist", to: "/shortlist" },
];

const company = [
  { label: "Why Propz Realty", to: "/why-propz" },
  { label: "Builders", to: "/developers" },
  { label: "Privacy Policy", to: "/privacy-policy" },
  { label: "Disclaimer", to: "/disclaimer" },
];

const account = [
  { label: "My Visits", to: "/my-visits" },
  { label: "Sign In", to: "/login" },
];

type SiteFooterProps = {
  className?: string;
};

export function SiteFooter({ className }: SiteFooterProps) {
  return (
    <footer
      className={cn(
        "relative overflow-hidden border-t border-white/45 bg-background/74 text-foreground backdrop-blur-xl",
        className
      )}
    >
      {/* Top accent */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      {/* Background radial */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_20%_-10%,hsl(var(--primary)/0.16),transparent_55%)]" />

      <div className="relative container py-14 md:py-16">
        {/* Top row */}
        <div className="flex flex-col gap-12 md:flex-row md:items-start md:gap-16">
          {/* Brand column */}
          <div className="max-w-xs">
            <Link to="/" className="inline-flex items-center gap-2 opacity-95 transition-opacity hover:opacity-100">
              <img src={PropzLogo} alt="Propz Realty" className="h-11 md:h-12" />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Verified new launches and ready homes across Bengaluru — compare, shortlist, and book guided site visits in one place.
            </p>
            <div className="mt-6 space-y-3">
              <a
                href="tel:8951615151"
                onClick={() => trackCta({ ctaType: "call", project: "Footer" })}
                className="flex items-center gap-3 text-sm font-semibold text-foreground transition-colors hover:text-primary"
              >
                <span className="glass-subtle flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                  <Phone className="h-4 w-4 text-primary" />
                </span>
                89516 15151
              </a>
              <a
                href="mailto:getintouch@propzrealty.in"
                className="flex items-center gap-3 text-sm font-semibold text-foreground transition-colors hover:text-primary"
              >
                <span className="glass-subtle flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                  <Mail className="h-4 w-4 text-primary" />
                </span>
                getintouch@propzrealty.in

              </a>
              <p className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="glass-subtle flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                  <MapPin className="h-4 w-4 text-primary/70" />
                </span>
                824, HRBR Layout 1st Block, 1st block, HRBR Extension, Kalyan Nagar, Bengaluru, Karnataka 560043
              </p>
            </div>
          </div>

          {/* Links grid */}
          <div className="grid flex-1 grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary/80">Explore</p>
              <ul className="mt-4 space-y-3">
                {explore.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="group flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
                    >
                      <ArrowRight className="h-3 w-3 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary/80">Company</p>
              <ul className="mt-4 space-y-3">
                {company.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="group flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
                    >
                      <ArrowRight className="h-3 w-3 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary/80">Account</p>
              <ul className="mt-4 space-y-3">
                {account.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="group flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
                    >
                      <ArrowRight className="h-3 w-3 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom row */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border/60 pt-8 text-xs text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Propz Realty · Bengaluru. All rights reserved.</span>
          <span className="max-w-md text-center sm:text-right">
            Property prices and availability are subject to change. Verify all details independently.
          </span>
        </div>

        <div className="mt-4 rounded-lg border border-border/50 bg-background/55 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Disclaimer:</span> Propz Realty is an independent real estate
          platform and acts as a channel partner for various developers. We are not the official developers or owners
          of the listed projects. All project details are provided by developers and may change without notice. Users
          are advised to verify all information directly with the respective developers before making any decisions.
          Propz Realty is not responsible for any discrepancies or losses arising from the use of this information.
        </div>
      </div>
    </footer>
  );
}
