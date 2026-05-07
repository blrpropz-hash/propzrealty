import { apiClient } from "@/lib/apiClient";

export interface SiteSettings {
  logoUrl: string;
  siteName: string;
  updatedAt?: string;
}

export const getPublicSettings = async (): Promise<SiteSettings> => {
  const res = await apiClient.get<{ data: SiteSettings }>("/settings");
  return res.data.data;
};

export const updateAdminSettings = async (payload: Partial<Pick<SiteSettings, "logoUrl" | "siteName">>) => {
  const res = await apiClient.put<{ data: SiteSettings }>("/admin/settings", payload);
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
