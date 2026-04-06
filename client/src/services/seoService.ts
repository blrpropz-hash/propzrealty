import axios from "axios";
import type { Project } from "@/services/projectService";
import { getApiBaseUrl } from "@/lib/apiBase";

const API_BASE = getApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE,
});

const getAdminPath = (path: string) => `/api/admin/${path}`;

export interface SeoSuggestion {
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  imageAlt: string;
  galleryAlts: string[];
}

export const generateProjectSeoWithClaude = async (
  project: Partial<Project>,
  language = "en"
): Promise<SeoSuggestion> => {
  const token = localStorage.getItem("token");
  const payload = {
    pageType: "project",
    language,
    inputData: {
      name: project.name,
      developer: project.developer || project.builder,
      location: project.location,
      area: project.area,
      type: project.type,
      status: project.status,
      priceRange: project.priceRange,
      sizes: project.sizes,
      amenities: project.amenities || [],
      description: project.description,
      image: project.image,
      gallery: project.gallery || [],
    },
  };

  try {
    const res = await api.post(getAdminPath("seo/generate"), payload, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return res.data.data as SeoSuggestion;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        error.message ||
        "SEO generation request failed";
      throw new Error(message);
    }
    throw error;
  }
};

export interface ExtractedProjectData {
  name?: string;
  developer?: string;
  location?: string;
  area?: string;
  type?: string;
  status?: string;
  priceRange?: string;
  pricePerSqft?: string;
  sizes?: string;
  units?: string;
  possession?: string;
  rera?: string;
  phone?: string;
  whatsapp?: string;
  description?: string;
  amenities?: string[];
  unitConfigs?: { type: string; size: string; price: string }[];
  /** Meta tags — same brochure AI pass as project fields */
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
}

export const extractProjectFromBrochure = async (
  file: File
): Promise<ExtractedProjectData> => {
  const token = localStorage.getItem("token");
  const fd = new FormData();
  fd.append("brochure", file);

  // Do NOT set Content-Type manually — axios must auto-set it with the multipart boundary
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  try {
    const res = await api.post(getAdminPath("brochure/extract"), fd, {
      headers,
      timeout: 65000,
    });
    return res.data.data as ExtractedProjectData;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        error.message ||
        "Brochure extraction failed";
      throw new Error(message);
    }
    throw error;
  }
};

