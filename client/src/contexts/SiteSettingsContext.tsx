import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getPublicSettings, type SiteSettings } from "@/services/settingsService";

interface SiteSettingsContextValue {
  settings: SiteSettings | null;
  reload: () => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  settings: null,
  reload: () => {},
});

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  const load = () => {
    getPublicSettings()
      .then(setSettings)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <SiteSettingsContext.Provider value={{ settings, reload: load }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
