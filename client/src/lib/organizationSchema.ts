/**
 * Shared Organization JSON-LD — values come from Global Website Settings.
 */
import { getSiteOrigin } from "@/lib/siteUrl";
import type { SiteBrandingSettings, SiteContactSettings } from "@/lib/siteSettings";
import { DEFAULT_CONTACT } from "@/lib/siteSettings";

export function getOrganizationId(siteBase?: string): string {
  const base = (siteBase || getSiteOrigin()).replace(/\/+$/, "");
  return `${base}#organization`;
}

type OrgOptions = {
  contact?: Partial<SiteContactSettings> | null;
  branding?: Partial<SiteBrandingSettings> | null;
  logoUrl?: string;
  siteName?: string;
};

function formatSchemaTelephone(raw?: string): string {
  const d = String(raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 10) return `+91-${d}`;
  if (d.startsWith("91") && d.length >= 12) return `+${d.slice(0, 2)}-${d.slice(2)}`;
  return `+${d}`;
}

/** Propz Realty — shared publisher / organization JSON-LD. */
export function buildOrganizationJsonLd(siteBase?: string, options?: OrgOptions) {
  const siteUrl = (siteBase || getSiteOrigin()).replace(/\/+$/, "");
  const contact = { ...DEFAULT_CONTACT, ...options?.contact, social: { ...DEFAULT_CONTACT.social, ...(options?.contact?.social || {}) } };
  const siteName = options?.branding?.siteName || options?.siteName || "Propz Realty";
  const logo =
    options?.branding?.logoUrl ||
    options?.logoUrl ||
    options?.branding?.defaultSeoImageUrl ||
    `${siteUrl}/assets/propz-logo-CNXhFUNN.png`;

  const sameAs = [
    contact.social.instagram,
    contact.social.facebook,
    contact.social.linkedin,
    contact.social.youtube,
    contact.social.x,
  ].filter(Boolean) as string[];

  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": getOrganizationId(siteUrl),
    name: siteName,
    url: siteUrl,
    logo,
    telephone: formatSchemaTelephone(contact.phonePrimary) || "+91-8951615151",
    email: contact.email || undefined,
    areaServed: "Bengaluru",
    ...(sameAs.length ? { sameAs } : {}),
    ...(contact.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: contact.address,
            addressLocality: "Bengaluru",
            addressRegion: "Karnataka",
            addressCountry: "IN",
          },
        }
      : {}),
  };
}
