import axios from "axios";
import type { Project } from "@/services/projectService";
import { apiClient } from "@/lib/apiClient";

const api = apiClient;

const getAdminPath = (path: string) => `/admin/${path}`;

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
    const res = await api.post(getAdminPath("seo/generate"), payload);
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

export interface GoogleDocWriteupImport {
  docId?: string;
  source?: string;
  filename?: string;
  slug?: string;
  slugUrl?: string;
  /** Short project name derived from SEO title (after "|") when present */
  name?: string;
  developer?: string;
  builder?: string;
  location?: string;
  area?: string;
  type?: string;
  status?: string;
  priceRange?: string;
  price?: string;
  pricePerSqft?: string;
  sizes?: string;
  units?: string;
  possession?: string;
  rera?: string;
  heroTitle?: string;
  seoTitle?: string;
  seoDescription?: string;
  publicDisplayName?: string;
  seoKeywords?: string[];
  description?: string;
  amenities?: string[];
  unitConfigs?: { type: string; size?: string; price: string }[];
  detailSections?: {
    about?: { title?: string; lead?: string; body?: string; intro?: string };
    unitConfiguration?: { title?: string; lead?: string; body?: string; intro?: string };
    location?: { title?: string; lead?: string; body?: string; intro?: string };
    amenities?: { title?: string; lead?: string; body?: string; intro?: string };
    developer?: { title?: string; body?: string; lead?: string; intro?: string };
    faq?: { intro?: string; title?: string; lead?: string; body?: string };
    expertOpinion?: { title?: string; body?: string; lead?: string; intro?: string };
  };
  faqs?: { question: string; answer: string }[];
  /** Present when import request includes current project fields */
  mergedFaqs?: { question: string; answer: string }[];
  faqAddonCount?: number;
  /** Import pipeline meta (Claude used, warnings) */
  _meta?: {
    aiUsed?: boolean;
    aiError?: string;
    warnings?: string[];
    source?: string;
    writeupChars?: number;
  };
}

export const importProjectFromGoogleDoc = async (
  url: string,
  project?: Partial<Project>,
): Promise<GoogleDocWriteupImport> => {
  return importProjectWriteup({ url, project });
};

/** Import Propz write-up from Google Doc URL and/or .docx — fills admin form fields (no DB write). */
export const importProjectWriteup = async (input: {
  url?: string;
  file?: File;
  project?: Partial<Project>;
}): Promise<GoogleDocWriteupImport> => {
  try {
    if (input.file) {
      const fd = new FormData();
      fd.append("file", input.file);
      if (input.project) {
        fd.append("project", JSON.stringify(input.project));
      }
      const res = await api.post(getAdminPath("google-doc/import"), fd, { timeout: 120000 });
      const data = res.data.data as GoogleDocWriteupImport;
      return { ...data, _meta: res.data.meta };
    }
    const url = String(input.url || "").trim();
    if (!url) throw new Error("Paste a Google Docs link or upload a .docx file");
    const res = await api.post(
      getAdminPath("google-doc/import"),
      { url, project: input.project },
      { timeout: 120000 },
    );
    const data = res.data.data as GoogleDocWriteupImport;
    return { ...data, _meta: res.data.meta };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        error.message ||
        "Write-up import failed";
      throw new Error(message);
    }
    throw error;
  }
};

export const extractProjectFromBrochure = async (
  file: File
): Promise<ExtractedProjectData> => {
  const fd = new FormData();
  fd.append("brochure", file);

  try {
    const res = await api.post(getAdminPath("brochure/extract"), fd, {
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

