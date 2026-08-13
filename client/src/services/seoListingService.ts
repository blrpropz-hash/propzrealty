import { apiClient } from "@/lib/apiClient";
import type { SeoListingConfig } from "@/lib/seoListings";

export type AdminSeoListing = SeoListingConfig & {
  seoKeywords?: string;
  featured?: boolean;
  isPublished?: boolean;
  sortOrder?: number;
  updatedAt?: string;
};

export const getPublicSeoListings = async (): Promise<SeoListingConfig[]> => {
  const res = await apiClient.get<{ data: AdminSeoListing[] }>("/seo-listings");
  return res.data.data || [];
};

export const getPublicSeoListingBySlug = async (slug: string): Promise<SeoListingConfig | null> => {
  try {
    const res = await apiClient.get<{ data: AdminSeoListing }>(`/seo-listings/${encodeURIComponent(slug)}`);
    return res.data.data || null;
  } catch {
    return null;
  }
};

export const getAdminSeoListings = async (): Promise<AdminSeoListing[]> => {
  const res = await apiClient.get<{ data: AdminSeoListing[] }>("/admin/seo-listings");
  return res.data.data || [];
};

export const createAdminSeoListing = async (payload: Partial<AdminSeoListing>) => {
  const res = await apiClient.post<{ data: AdminSeoListing; message: string }>("/admin/seo-listings", payload);
  return res.data;
};

export const updateAdminSeoListing = async (slug: string, payload: Partial<AdminSeoListing>) => {
  const res = await apiClient.put<{ data: AdminSeoListing; message: string }>(
    `/admin/seo-listings/${encodeURIComponent(slug)}`,
    payload,
  );
  return res.data;
};

export const deleteAdminSeoListing = async (slug: string) => {
  const res = await apiClient.delete<{ message: string }>(`/admin/seo-listings/${encodeURIComponent(slug)}`);
  return res.data;
};

export const seedDefaultAdminSeoListings = async () => {
  const res = await apiClient.post<{ message: string; created: number; updated: number; total: number }>(
    "/admin/seo-listings/seed-defaults",
  );
  return res.data;
};
