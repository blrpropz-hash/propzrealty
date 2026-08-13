import { Link } from "react-router-dom";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { trackCta } from "@/lib/ctaTracker";
import {
  enabledSortedLinks,
  formatPhoneDisplay,
  getMailtoHref,
  getTelHref,
} from "@/lib/siteSettings";

/** Legacy dark footer — kept in sync with Global Website Settings when referenced. */
export default function LuxuryFooter() {
  const { branding, contact, footer } = useSiteSettings();
  const columns = [...(footer.columns || [])]
    .filter((c) => c.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .slice(0, 2);

  return (
    <footer className="border-t border-luxury-border bg-luxury-heading text-white/85">
      <div className="container py-14 md:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandLogo
              src={branding.darkLogoUrl || branding.logoUrl}
              alt={branding.siteName || "Propz Realty"}
              className="h-11 brightness-0 invert"
            />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/65">
              {footer.companyDescription ||
                "Bengaluru's luxury real estate advisory — verified projects, private guidance, and guided site visits."}
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.id || col.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-luxury-accent">{col.title}</p>
              <ul className="mt-4 space-y-2 text-sm">
                {enabledSortedLinks(col.links).map((item) => (
                  <li key={item.id || item.href}>
                    {item.external ? (
                      <a href={item.href} className="hover:text-white">
                        {item.label}
                      </a>
                    ) : (
                      <Link to={item.href} className="hover:text-white">
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-luxury-accent">Contact</p>
            <ul className="mt-4 space-y-3 text-sm">
              {contact.address ? (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-luxury-accent" />
                  {contact.address}
                </li>
              ) : null}
              {contact.phonePrimary ? (
                <li>
                  <a
                    href={getTelHref(contact.phonePrimary)}
                    className="flex items-center gap-2 hover:text-white"
                    onClick={() => trackCta({ ctaType: "call", project: "Footer" })}
                  >
                    <Phone className="h-4 w-4 text-luxury-accent" />
                    {formatPhoneDisplay(contact.phonePrimary)}
                  </a>
                </li>
              ) : null}
              {contact.email ? (
                <li>
                  <a href={getMailtoHref(contact.email)} className="flex items-center gap-2 hover:text-white">
                    <Mail className="h-4 w-4 text-luxury-accent" /> {contact.email}
                  </a>
                </li>
              ) : null}
              {contact.social.instagram ? (
                <li>
                  <a
                    href={contact.social.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-white"
                  >
                    <Instagram className="h-4 w-4 text-luxury-accent" /> Instagram
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-white/45">
          {footer.copyrightText?.trim() ||
            `© ${new Date().getFullYear()} ${branding.siteName || "Propz Realty"}. All rights reserved.`}
        </div>
      </div>
    </footer>
  );
}
