import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, ChevronDown, Instagram, Facebook, Linkedin, Youtube } from "lucide-react";
import { cn } from "@/lib/utils";
import BrandLogo from "@/components/BrandLogo";
import { trackCta } from "@/lib/ctaTracker";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import {
  enabledSortedLinks,
  formatPhoneDisplay,
  getMailtoHref,
  getTelHref,
} from "@/lib/siteSettings";

type SiteFooterProps = {
  className?: string;
  fullBleed?: boolean;
};

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function SiteFooter({ className, fullBleed = false }: SiteFooterProps) {
  const { branding, contact, footer } = useSiteSettings();
  const year = new Date().getFullYear();
  const copyright =
    footer.copyrightText?.trim() ||
    `© ${year} ${branding.siteName || "Propz Realty"} · Bengaluru`;

  const columns = [...(footer.columns || [])]
    .filter((c) => c && c.enabled !== false && c.title)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const socialEntries = [
    { key: "instagram", href: contact.social.instagram, Icon: Instagram, label: "Instagram" },
    { key: "facebook", href: contact.social.facebook, Icon: Facebook, label: "Facebook" },
    { key: "linkedin", href: contact.social.linkedin, Icon: Linkedin, label: "LinkedIn" },
    { key: "youtube", href: contact.social.youtube, Icon: Youtube, label: "YouTube" },
    { key: "x", href: contact.social.x, Icon: XIcon, label: "X" },
  ].filter((s) => Boolean(s.href));

  const addressHref = contact.mapsUrl || undefined;
  /** Mobile: only first column open by default to keep footer short. */
  const [openCol, setOpenCol] = useState<string | null>(() => columns[0]?.id || columns[0]?.title || null);

  return (
    <footer
      className={cn(
        "relative overflow-hidden border-t border-luxury-border bg-luxury-bg text-foreground",
        className,
      )}
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      <div className={cn("relative py-5 md:py-[15px]", fullBleed ? "w-full px-[15px]" : "container")}>
        {/* Brand + contact — compact on mobile */}
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:gap-16">
          <div className="max-w-xs">
            <Link to="/" className="inline-flex items-center gap-2 opacity-95 transition-opacity hover:opacity-100">
              <BrandLogo
                src={branding.logoUrl}
                alt={branding.siteName || "Propz Realty"}
                className="h-9 md:h-12"
              />
            </Link>
            {footer.companyDescription ? (
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground md:mt-4 md:line-clamp-none md:text-sm">
                {footer.companyDescription}
              </p>
            ) : null}
            {footer.showContact !== false ? (
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 md:mt-6 md:flex-col md:space-y-3 md:gap-0">
                {contact.phonePrimary ? (
                  <a
                    href={getTelHref(contact.phonePrimary)}
                    onClick={() => trackCta({ ctaType: "call", project: "Footer" })}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-primary md:hidden" />
                    <span className="glass-subtle hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg md:flex">
                      <Phone className="h-4 w-4 text-primary" />
                    </span>
                    {formatPhoneDisplay(contact.phonePrimary)}
                  </a>
                ) : null}
                {contact.email ? (
                  <a
                    href={getMailtoHref(contact.email)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0 text-primary md:hidden" />
                    <span className="glass-subtle hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg md:flex">
                      <Mail className="h-4 w-4 text-primary" />
                    </span>
                    <span className="truncate">{contact.email}</span>
                  </a>
                ) : null}
                {contact.address ? (
                  addressHref ? (
                    <a
                      href={addressHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hidden items-start gap-3 text-sm text-muted-foreground transition-colors hover:text-primary md:flex"
                    >
                      <span className="glass-subtle flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <MapPin className="h-4 w-4 text-primary/70" />
                      </span>
                      {contact.address}
                    </a>
                  ) : (
                    <p className="hidden items-start gap-3 text-sm text-muted-foreground md:flex">
                      <span className="glass-subtle flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <MapPin className="h-4 w-4 text-primary/70" />
                      </span>
                      {contact.address}
                    </p>
                  )
                ) : null}
              </div>
            ) : null}

            {footer.showSocial !== false && socialEntries.length > 0 ? (
              <div className="mt-3 flex items-center gap-2 md:hidden">
                {socialEntries.map(({ key, href, Icon, label }) => (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${branding.siteName || "Propz Realty"} on ${label}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-white text-primary"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {/* Links: accordion on mobile, grid on desktop */}
          <div className="hidden flex-1 grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-12 md:grid">
            {columns.map((col) => {
              const links = enabledSortedLinks(col.links);
              return (
                <div key={col.id || col.title}>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary/80">{col.title}</p>
                  <ul className="mt-4 space-y-3">
                    {links.map((item) => (
                      <li key={item.id || item.href}>
                        {item.external || item.href.startsWith("http") || item.href.endsWith(".txt") ? (
                          <a
                            href={item.href}
                            className="text-sm text-muted-foreground transition-colors hover:text-primary"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <Link
                            to={item.href}
                            className="text-sm text-muted-foreground transition-colors hover:text-primary"
                          >
                            {item.label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <div className="divide-y divide-border/50 rounded-xl border border-border/50 bg-white/60 md:hidden">
            {columns.map((col) => {
              const key = col.id || col.title;
              const links = enabledSortedLinks(col.links);
              const open = openCol === key;
              return (
                <div key={key}>
                  <button
                    type="button"
                    onClick={() => setOpenCol(open ? null : key)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left"
                    aria-expanded={open}
                  >
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-primary/80">
                      {col.title}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                        open && "rotate-180",
                      )}
                    />
                  </button>
                  {open ? (
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-2 px-3.5 pb-3">
                      {links.map((item) => (
                        <li key={item.id || item.href}>
                          {item.external || item.href.startsWith("http") || item.href.endsWith(".txt") ? (
                            <a
                              href={item.href}
                              className="block text-[13px] leading-snug text-muted-foreground hover:text-primary"
                            >
                              {item.label}
                            </a>
                          ) : (
                            <Link
                              to={item.href}
                              className="block text-[13px] leading-snug text-muted-foreground hover:text-primary"
                            >
                              {item.label}
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 border-t border-border/60 pt-4 md:mt-12 md:pt-8">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:justify-between md:gap-6">
            <span className="text-center text-[11px] text-muted-foreground sm:text-left md:text-xs">
              {copyright}
            </span>
            {footer.showSocial !== false && socialEntries.length > 0 ? (
              <div className="hidden flex-wrap items-center justify-center gap-2 md:flex">
                {socialEntries.map(({ key, href, Icon, label }) => (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${branding.siteName || "Propz Realty"} on ${label}`}
                    className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-white/80 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    {key === "instagram" ? "@propzrealty" : label}
                  </a>
                ))}
              </div>
            ) : null}
            <span className="hidden max-w-md text-center text-xs text-muted-foreground sm:text-right md:block">
              Property prices and availability are subject to change. Verify all details independently.
            </span>
          </div>
        </div>

        {footer.disclaimerText ? (
          <details className="mt-3 rounded-lg border border-border/50 bg-white/55 md:mt-4">
            <summary className="cursor-pointer px-3 py-2 text-[11px] font-semibold text-foreground md:px-4 md:text-xs">
              Disclaimer
            </summary>
            <p className="border-t border-border/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground md:px-4 md:text-xs">
              {footer.disclaimerText}
            </p>
          </details>
        ) : null}

        {footer.reraText ? (
          <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-muted-foreground md:mt-3 md:line-clamp-none md:text-xs">
            {footer.reraText}
          </p>
        ) : null}
      </div>
    </footer>
  );
}
