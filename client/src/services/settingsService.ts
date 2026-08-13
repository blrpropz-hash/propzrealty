import { apiClient } from "@/lib/apiClient";
import type {
  SiteBrandingSettings,
  SiteContactSettings,
  SiteFooterSettings,
  SiteNavigationSettings,
} from "@/lib/siteSettings";
import type { HomeSectionConfig } from "@/lib/homepageBuilder";

export type SiteFaqItem = { question: string; answer: string };

export type HomeHeroBanner = { url: string; alt?: string };

export type HomepagePublicSettings = {
  sections: HomeSectionConfig[];
  publishedAt?: string | null;
  /** Additive CMS opt-in — default catalog keeps existing section catalog. */
  layoutMode?: "catalog" | "blocks";
  blocks?: import("@/cms/types").ContentBlock[];
};

export interface SiteSettings {
  logoUrl: string;
  siteName: string;
  homeFaqs?: SiteFaqItem[];
  homeHeroBanners?: HomeHeroBanner[];
  contact?: SiteContactSettings;
  branding?: SiteBrandingSettings;
  navigation?: SiteNavigationSettings;
  footer?: SiteFooterSettings;
  homepage?: HomepagePublicSettings;
  updatedAt?: string;
}

export const getPublicSettings = async (): Promise<SiteSettings> => {
  const res = await apiClient.get<{ data: SiteSettings }>("/settings");
  return res.data.data;
};

export type AdminSettingsPayload = Partial<
  Pick<
    SiteSettings,
    | "logoUrl"
    | "siteName"
    | "homeFaqs"
    | "homeHeroBanners"
    | "contact"
    | "branding"
    | "navigation"
    | "footer"
  >
>;

export const updateAdminSettings = async (payload: AdminSettingsPayload) => {
  const res = await apiClient.put<{ data: SiteSettings }>("/admin/settings", payload);
  return res.data.data;
};

export const uploadHeroBanner = async (file: File, alt = ""): Promise<SiteSettings> => {
  const form = new FormData();
  form.append("banner", file);
  if (alt.trim()) form.append("alt", alt.trim());
  const res = await apiClient.post<{ data: SiteSettings }>("/admin/settings/hero-banner", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data;
};

export const uploadLogo = async (file: File): Promise<SiteSettings> => {
  const form = new FormData();
  form.append("logo", file);
  const res = await apiClient.post<{ data: SiteSettings }>("/admin/settings/logo", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data;
};

/** Generic admin image upload returning a public URL (Media Library–compatible). */
export const uploadSettingsAsset = async (file: File): Promise<string> => {
  const form = new FormData();
  form.append("file", file);
  const res = await apiClient.post<{ data?: { fileUrl?: string }; fileUrl?: string }>(
    "/admin/upload",
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  const url = res.data?.data?.fileUrl || res.data?.fileUrl || "";
  if (!url) throw new Error("Upload failed");
  return url;
};
