import axios from "axios";
import { apiClient } from "@/lib/apiClient";

export type ImportFieldValue = {
  title?: string;
  body?: string;
  lists?: string[][];
  tables?: string[][][];
};

export type ImportFieldEntry = {
  value: ImportFieldValue;
  confidence: number; // 0-100
  source: "heuristic" | "ai" | string;
};

/** Matches server `lib/cms/import/*Pipeline.js` return shape — read-only, nothing is saved until Apply. */
export type ImportReport = {
  fields: Record<string, ImportFieldEntry>;
  overallConfidence: number;
  aiAssisted: boolean;
  warnings: string[];
  missing: string[];
  sourceType: "googleDoc" | "file" | "html";
  unmatchedSections?: { heading: string; body: string }[];
};

export const PROJECT_IMPORT_FIELD_LABELS: Record<string, string> = {
  about: "About",
  amenities: "Amenities",
  location: "Location & neighbourhood",
  faq: "FAQ",
  floorPlans: "Floor plans / pricing",
  developer: "Developer",
  expertOpinion: "Expert opinion",
  gallery: "Gallery",
  video: "Video",
};

export const BLOG_IMPORT_FIELD_LABELS: Record<string, string> = {
  title: "Title",
  excerpt: "Excerpt",
  slug: "Slug",
  content: "Content",
  seo: "SEO description",
};

function toErrorMessage(error: unknown, fallback: string): Error {
  if (axios.isAxiosError(error)) {
    const message =
      (error.response?.data as { message?: string } | undefined)?.message ||
      error.message ||
      fallback;
    return new Error(message);
  }
  return error instanceof Error ? error : new Error(fallback);
}

/** Preview a DOCX file or Google Doc project import — read-only, returns a confidence report. */
export async function previewProjectImport(input: {
  file?: File;
  googleDocUrl?: string;
}): Promise<ImportReport> {
  try {
    if (input.file) {
      const fd = new FormData();
      fd.append("file", input.file);
      const res = await apiClient.post("/admin/import/project", fd, { timeout: 60000 });
      return res.data.data as ImportReport;
    }
    const res = await apiClient.post(
      "/admin/import/project",
      { googleDocUrl: input.googleDocUrl },
      { timeout: 60000 },
    );
    return res.data.data as ImportReport;
  } catch (error) {
    throw toErrorMessage(error, "Import preview failed");
  }
}

/** Apply a previously previewed project import onto an existing project — writes immediately (fill-empty-only unless `overwrite`). */
export async function applyProjectImport(params: {
  projectId: string;
  report: ImportReport;
  overwrite?: boolean;
  fieldAllowlist?: string[];
}): Promise<{ project: Record<string, unknown>; changedFields: string[] }> {
  try {
    const res = await apiClient.post("/admin/import/project/apply", params);
    return res.data.data as { project: Record<string, unknown>; changedFields: string[] };
  } catch (error) {
    throw toErrorMessage(error, "Import apply failed");
  }
}

/** Preview a DOCX/HTML blog import — read-only. Google Doc URLs are not supported for blog import. */
export async function previewBlogImport(input: { file?: File; html?: string }): Promise<ImportReport> {
  try {
    if (input.file) {
      const fd = new FormData();
      fd.append("file", input.file);
      const res = await apiClient.post("/admin/import/blog", fd, { timeout: 60000 });
      return res.data.data as ImportReport;
    }
    const res = await apiClient.post("/admin/import/blog", { html: input.html }, { timeout: 60000 });
    return res.data.data as ImportReport;
  } catch (error) {
    throw toErrorMessage(error, "Import preview failed");
  }
}

/** Apply a blog import. Omit `blogId` to get back a draft field payload for a not-yet-created post. */
export async function applyBlogImport(params: {
  blogId?: string;
  report: ImportReport;
  overwrite?: boolean;
  fieldAllowlist?: string[];
}): Promise<{ post: Record<string, unknown>; changedFields: string[] }> {
  try {
    const res = await apiClient.post("/admin/import/blog/apply", params);
    return res.data.data as { post: Record<string, unknown>; changedFields: string[] };
  } catch (error) {
    throw toErrorMessage(error, "Import apply failed");
  }
}
