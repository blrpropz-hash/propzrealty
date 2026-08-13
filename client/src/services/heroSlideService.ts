import { apiClient } from "@/lib/apiClient";

export type HeroSlideTextAlignment = "left" | "center" | "right";
export type HeroSlideAnimation = "fade" | "slide" | "zoom";

export interface HeroSlide {
  _id: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  heading: string;
  subtitle: string;
  cta1Label: string;
  cta1Url: string;
  cta2Label: string;
  cta2Url: string;
  overlayStrength: number;
  textAlignment: HeroSlideTextAlignment;
  animationType: HeroSlideAnimation;
  sortOrder: number;
  isEnabled: boolean;
  showText?: boolean;
  scheduleStart?: string | null;
  scheduleEnd?: string | null;
}

export const getPublicHeroSlides = async (): Promise<HeroSlide[]> => {
  const res = await apiClient.get<{ data: HeroSlide[] }>("/hero-slides");
  return res.data.data || [];
};

export const getAdminHeroSlides = async (): Promise<HeroSlide[]> => {
  const res = await apiClient.get<{ data: HeroSlide[] }>("/admin/hero-slides");
  return res.data.data || [];
};

export const createAdminHeroSlide = async (payload: Partial<HeroSlide>) => {
  const res = await apiClient.post<{ data: HeroSlide; message: string }>("/admin/hero-slides", payload);
  return res.data;
};

export const updateAdminHeroSlide = async (id: string, payload: Partial<HeroSlide>) => {
  const res = await apiClient.put<{ data: HeroSlide; message: string }>(`/admin/hero-slides/${id}`, payload);
  return res.data;
};

export const deleteAdminHeroSlide = async (id: string) => {
  const res = await apiClient.delete<{ message: string }>(`/admin/hero-slides/${id}`);
  return res.data;
};

export const reorderAdminHeroSlides = async (order: string[]) => {
  const res = await apiClient.put<{ data: HeroSlide[]; message: string }>("/admin/hero-slides/reorder", { order });
  return res.data;
};

export const seedStarterHeroSlides = async (opts?: { replace?: boolean }) => {
  const res = await apiClient.post<{ data: HeroSlide[]; message: string }>(
    "/admin/hero-slides/seed-starters",
    { replace: opts?.replace === true },
  );
  return res.data;
};

export const uploadHeroSlideImage = async (id: string, kind: "desktop" | "mobile", file: File) => {
  const form = new FormData();
  form.append("image", file);
  const res = await apiClient.post<{ data: HeroSlide; message: string }>(
    `/admin/hero-slides/${id}/${kind}-image`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return res.data;
};
