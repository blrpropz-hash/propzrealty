/**
 * Global website contact/branding helpers.
 * Single source of truth: SiteSettings from /api/settings.
 */

export type SiteSocialLinks = {
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  youtube?: string;
  x?: string;
};

export type SiteContactSettings = {
  phonePrimary: string;
  phoneSecondary: string;
  whatsapp: string;
  email: string;
  address: string;
  mapsUrl: string;
  businessHours: string;
  social: SiteSocialLinks;
};

export type SiteBrandingSettings = {
  siteName: string;
  logoUrl: string;
  darkLogoUrl: string;
  faviconUrl: string;
  defaultSeoImageUrl: string;
};

export type SiteNavLink = {
  id: string;
  label: string;
  href: string;
  external?: boolean;
  enabled?: boolean;
  order?: number;
};

export type SiteNavCta = {
  id: string;
  type: "tel" | "link" | "whatsapp" | "action";
  label: string;
  href?: string;
  action?: string;
  enabled?: boolean;
  order?: number;
};

export type SiteNavigationSettings = {
  desktopLinks: SiteNavLink[];
  mobileLinks: SiteNavLink[];
  headerCtas: SiteNavCta[];
  showAreasMenu: boolean;
};

export type SiteFooterColumn = {
  id: string;
  title: string;
  enabled?: boolean;
  order?: number;
  links: SiteNavLink[];
};

export type SiteFooterSettings = {
  companyDescription: string;
  copyrightText: string;
  disclaimerText: string;
  reraText: string;
  showContact: boolean;
  showSocial: boolean;
  columns: SiteFooterColumn[];
};

export const DEFAULT_CONTACT: SiteContactSettings = {
  phonePrimary: "8951615151",
  phoneSecondary: "",
  whatsapp: "8951615151",
  email: "getintouch@propzrealty.in",
  address:
    "824, HRBR Layout 1st Block, 1st block, HRBR Extension, Kalyan Nagar, Bengaluru, Karnataka 560043",
  mapsUrl: "",
  businessHours: "Mon–Sat · 10:00 AM – 7:00 PM",
  social: {
    instagram: "https://www.instagram.com/propzrealty",
    facebook: "",
    linkedin: "",
    youtube: "",
    x: "",
  },
};

export const DEFAULT_DESKTOP_LINKS: SiteNavLink[] = [
  { id: "home", label: "Home", href: "/", enabled: true, order: 0 },
  { id: "projects", label: "Projects", href: "/projects", enabled: true, order: 1 },
  { id: "blog", label: "Blog", href: "/blog", enabled: true, order: 2 },
  { id: "about", label: "About", href: "/about", enabled: true, order: 3 },
  { id: "why-propz", label: "Why Propz Realty", href: "/why-propz", enabled: true, order: 4 },
];

export const DEFAULT_HEADER_CTAS: SiteNavCta[] = [
  { id: "call", type: "tel", label: "Call", enabled: true, order: 0 },
  { id: "custom-search", type: "action", label: "Custom Search", action: "custom_search", enabled: true, order: 1 },
];

export const DEFAULT_FOOTER_COLUMNS: SiteFooterColumn[] = [
  {
    id: "explore",
    title: "Explore",
    enabled: true,
    order: 0,
    links: [
      { id: "f-home", label: "Home", href: "/", enabled: true, order: 0 },
      { id: "f-projects", label: "Projects", href: "/projects", enabled: true, order: 1 },
      { id: "f-blog", label: "Blog", href: "/blog", enabled: true, order: 2 },
      { id: "f-shortlist", label: "Shortlist", href: "/shortlist", enabled: true, order: 3 },
    ],
  },
  {
    id: "company",
    title: "Company",
    enabled: true,
    order: 1,
    links: [
      { id: "f-why", label: "Why Propz Realty", href: "/why-propz", enabled: true, order: 0 },
      { id: "f-builders", label: "Builders", href: "/developers", enabled: true, order: 1 },
      { id: "f-privacy", label: "Privacy Policy", href: "/privacy-policy", enabled: true, order: 2 },
      { id: "f-disclaimer", label: "Disclaimer", href: "/disclaimer", enabled: true, order: 3 },
      { id: "f-sitemap", label: "Sitemap", href: "/sitemap", enabled: true, order: 4 },
      { id: "f-llms", label: "llms.txt", href: "/llms.txt", external: true, enabled: true, order: 5 },
    ],
  },
  {
    id: "account",
    title: "Account",
    enabled: true,
    order: 2,
    links: [{ id: "f-login", label: "Sign In", href: "/login", enabled: true, order: 0 }],
  },
];

export const DEFAULT_FOOTER: SiteFooterSettings = {
  companyDescription:
    "Verified new launches and ready homes across Bengaluru — private advisory, personalized matches, and guided decisions with Propz Realty.",
  copyrightText: "",
  disclaimerText:
    "Propz Realty is an independent real estate platform and acts as a channel partner for various developers. We are not the official developers or owners of the listed projects. All project details are provided by developers and may change without notice. Users are advised to verify all information directly with the respective developers before making any decisions. Propz Realty is not responsible for any discrepancies or losses arising from the use of this information.",
  reraText: "",
  showContact: true,
  showSocial: true,
  columns: DEFAULT_FOOTER_COLUMNS,
};

/** Last 10 digits for tel:/display; keeps leading country code digits if longer. */
export function normalizePhoneDigits(raw?: string | null): string {
  return String(raw || "").replace(/\D/g, "").slice(-12);
}

export function formatPhoneDisplay(raw?: string | null): string {
  const d = normalizePhoneDigits(raw);
  if (d.length === 10) return `${d.slice(0, 5)} ${d.slice(5)}`;
  if (d.length === 12 && d.startsWith("91")) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  return d || "";
}

export function getTelHref(raw?: string | null): string {
  const d = normalizePhoneDigits(raw);
  if (!d) return "#";
  if (d.length === 10) return `tel:+91${d}`;
  if (d.startsWith("91") && d.length >= 12) return `tel:+${d}`;
  return `tel:+${d}`;
}

export function getWhatsAppHref(raw?: string | null, message?: string): string {
  let d = normalizePhoneDigits(raw);
  if (!d) return "#";
  if (d.length === 10) d = `91${d}`;
  const base = `https://wa.me/${d}`;
  if (!message?.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}

export function getMailtoHref(email?: string | null): string {
  const e = String(email || "").trim();
  return e ? `mailto:${e}` : "#";
}

export function enabledSortedLinks(links?: SiteNavLink[] | null): SiteNavLink[] {
  return [...(links || [])]
    .filter((l) => l && l.enabled !== false && l.label && l.href)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function enabledSortedCtas(ctas?: SiteNavCta[] | null): SiteNavCta[] {
  return [...(ctas || [])]
    .filter((c) => c && c.enabled !== false && c.label)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function mergeContact(partial?: Partial<SiteContactSettings> | null): SiteContactSettings {
  return {
    ...DEFAULT_CONTACT,
    ...partial,
    phonePrimary: String(partial?.phonePrimary || DEFAULT_CONTACT.phonePrimary).replace(/\D/g, "") || DEFAULT_CONTACT.phonePrimary,
    phoneSecondary: "",
    whatsapp: String(partial?.whatsapp || DEFAULT_CONTACT.whatsapp).replace(/\D/g, "") || DEFAULT_CONTACT.whatsapp,
    social: { ...DEFAULT_CONTACT.social, ...(partial?.social || {}) },
  };
}

export function mergeFooter(partial?: Partial<SiteFooterSettings> | null): SiteFooterSettings {
  return {
    ...DEFAULT_FOOTER,
    ...partial,
    columns:
      partial?.columns && partial.columns.length > 0 ? partial.columns : DEFAULT_FOOTER_COLUMNS,
  };
}

export function mergeNavigation(
  partial?: Partial<SiteNavigationSettings> | null,
): SiteNavigationSettings {
  const withBlog = (links: SiteNavLink[]): SiteNavLink[] => {
    const hasBlog = links.some(
      (item) => item.id === "blog" || String(item.href || "").replace(/\/+$/, "") === "/blog",
    );
    if (hasBlog) return links;
    const maxOrder = links.reduce((max, item) => Math.max(max, Number(item.order) || 0), -1);
    return [
      ...links,
      { id: "blog", label: "Blog", href: "/blog", enabled: true, order: maxOrder + 1 },
    ].sort((a, b) => a.order - b.order);
  };

  const desktop =
    partial?.desktopLinks && partial.desktopLinks.length > 0
      ? partial.desktopLinks
      : DEFAULT_DESKTOP_LINKS;
  const mobile =
    partial?.mobileLinks && partial.mobileLinks.length > 0
      ? partial.mobileLinks
      : partial?.desktopLinks && partial.desktopLinks.length > 0
        ? partial.desktopLinks
        : DEFAULT_DESKTOP_LINKS;

  return {
    desktopLinks: withBlog(desktop),
    mobileLinks: withBlog(mobile),
    headerCtas:
      partial?.headerCtas && partial.headerCtas.length > 0 ? partial.headerCtas : DEFAULT_HEADER_CTAS,
    showAreasMenu: partial?.showAreasMenu !== false,
  };
}
