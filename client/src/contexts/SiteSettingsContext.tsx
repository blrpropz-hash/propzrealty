import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getPublicSettings, type SiteSettings } from "@/services/settingsService";
import {
  mergeContact,
  mergeFooter,
  mergeNavigation,
  type SiteBrandingSettings,
  type SiteContactSettings,
  type SiteFooterSettings,
  type SiteNavigationSettings,
} from "@/lib/siteSettings";

interface SiteSettingsContextValue {
  settings: SiteSettings | null;
  contact: SiteContactSettings;
  branding: SiteBrandingSettings;
  navigation: SiteNavigationSettings;
  footer: SiteFooterSettings;
  reload: () => void;
  loading: boolean;
}

const emptyBranding = (settings: SiteSettings | null): SiteBrandingSettings => ({
  siteName: settings?.branding?.siteName || settings?.siteName || "Propz Realty",
  logoUrl: settings?.branding?.logoUrl || settings?.logoUrl || "",
  darkLogoUrl: settings?.branding?.darkLogoUrl || "",
  faviconUrl: settings?.branding?.faviconUrl || "",
  defaultSeoImageUrl: settings?.branding?.defaultSeoImageUrl || "",
});

const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  settings: null,
  contact: mergeContact(),
  branding: emptyBranding(null),
  navigation: mergeNavigation(),
  footer: mergeFooter(),
  reload: () => {},
  loading: true,
});

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    getPublicSettings()
      .then((data) => {
        setSettings(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const favicon = settings?.branding?.faviconUrl || "";
    if (!favicon || typeof document === "undefined") return;
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = favicon;
  }, [settings?.branding?.faviconUrl]);

  const value: SiteSettingsContextValue = {
    settings,
    contact: mergeContact(settings?.contact),
    branding: emptyBranding(settings),
    navigation: mergeNavigation(settings?.navigation),
    footer: mergeFooter(settings?.footer),
    reload: load,
    loading,
  };

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
