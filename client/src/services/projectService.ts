import axios from "axios";
import { apiClient } from "@/lib/apiClient";
import type { ContentBlock, PageNavItem, ProjectMasterPlan } from "@/cms/types";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableProjectFetchError = (error: unknown): boolean => {
  if (!axios.isAxiosError(error)) return false;
  if (!error.response) return true;
  const status = error.response.status;
  return status >= 500 || status === 408 || status === 429;
};

async function withProjectFetchRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isRetryableProjectFetchError(error) || i === attempts - 1) break;
      await sleep(600 * (i + 1));
    }
  }
  throw lastError;
}

export interface Project {
  id?: string; // frontend expects `id` in several places
  _id?: string;
  slug?: string;
  previousSlugs?: string[];
  name: string;
  developer?: string; // frontend compatibility
  builder?: string;   // backend field
  location?: string;
  locationLink?: string;
  area?: string;
  latitude?: number | null;
  longitude?: number | null;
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
  /** Short name for cards, breadcrumb, and section labels (e.g. "Isha HiLife"). */
  publicDisplayName?: string;
  /** Long SEO title for hero banner — shown exactly as entered. */
  heroTitle?: string;
  detailSections?: Record<
    string,
    { title?: string; lead?: string; intro?: string; body?: string; eyebrow?: string }
  >;
  pageLayout?: {
    version?: number;
    mode?: "legacy" | "blocks";
    blocks?: ContentBlock[];
    nav?: PageNavItem[];
    seo?: { title?: string; description?: string; keywords?: string };
  };
  masterPlan?: Partial<ProjectMasterPlan>;
  /** Client-only, derived by resolveProjectPageClient — never sent to the API. */
  resolvedPage?: {
    mode?: "legacy" | "blocks";
    blocks?: ContentBlock[];
    nav?: PageNavItem[];
    masterPlanVisible?: boolean;
  };
  amenities?: string[];
  image?: string;
  imageAlt?: string;  // SEO alt text for cover image
  gallery?: string[];
  galleryAlts?: string[]; // SEO alt text per gallery image
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  canonicalUrl?: string;
  ogImage?: string;
  schemaMarkup?: string;
  faqs?: { question: string; answer: string }[];
  specifications?: { label: string; value: string }[];
  connectivity?: { label: string; value: string }[];
  nearbyPlaces?: { category?: string; name: string; distance?: string }[];
  /** Hero stats strip — label + value pairs. Empty = derived from price, sizes, etc. */
  highlightItems?: { label: string; value: string }[];
  favicon?: string;
  images?: string[];
  unitConfigs?: {
    type: string;
    size?: string;
    superBuiltUp?: string;
    carpetArea?: string;
    price: string;
    floorPlanUrl?: string;
    /** Accessible alt text for the floor plan image */
    floorPlanAlt?: string;
  }[];
  virtualTour?: string;
  youtubeUrl?: string;
  instagramReelUrl?: string;
  brochureUrl?: string;
  /** Developer-uploaded pricing PDF — not shown on public listing; links can be sent via WhatsApp */
  costSheetUrl?: string;
  priceHistory?: { date: string; price: string }[];
  createdAt?: string;
  approvalStatus?: "draft" | "approved" | "rejected";
  isPublished?: boolean;
  isFeatured?: boolean;
  isTrending?: boolean;
  isLuxury?: boolean;
  isReadyToMove?: boolean;
  isNewLaunch?: boolean;
  completeness?: { score: number; checks?: { key: string; weight: number; ok: boolean }[] };
  developerId?: string | {
    _id?: string;
    name?: string;
    phone?: string;
    email?: string;
    username?: string;
  };
  createdBy?: "admin" | "developer" | "system";
}

const firstString = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim() : undefined;

/** Payload sent to admin create/update — keeps page copy fields (incl. pageLayout/masterPlan), drops client-only keys. */
export function prepareProjectForApi(project: Partial<Project>): Partial<Project> {
  const copy = { ...project } as Project & { _id?: string; __v?: number; updatedAt?: string };
  const { id, _id, __v, createdAt, updatedAt, resolvedPage, ...rest } = copy;
  void id;
  void _id;
  void __v;
  void createdAt;
  void updatedAt;
  void resolvedPage; // client-only (server-computed) — never sent back to the API
  return {
    ...rest,
    detailSections:
      rest.detailSections && typeof rest.detailSections === "object"
        ? rest.detailSections
        : {},
    publicDisplayName: rest.publicDisplayName?.trim() || "",
    heroTitle: rest.heroTitle?.trim() || "",
    highlightItems: Array.isArray(rest.highlightItems) ? rest.highlightItems : [],
  };
}

const normalizeProject = (p: Project): Project => {
  if (!p) return p;
  const developer = firstString(p.developer) ?? firstString(p.builder) ?? "";
  const builder = firstString(p.builder) ?? firstString(p.developer) ?? "";
  let image = firstString(p.image);
  if (!image) {
    if (Array.isArray(p.images) && p.images.length) {
      image = firstString(p.images[0]);
    }
    if (!image && Array.isArray(p.gallery) && p.gallery.length) {
      image = firstString(p.gallery[0]);
    }
  }
  return {
    ...p,
    id: p.id || p._id,
    developer,
    builder,
    image,
  };
};

/**
 * Admin mutations often return `{ message, data: project }`. GET `/project/:id` returns the document directly.
 */
const unwrapProjectPayload = (raw: unknown): Project => {
  if (raw && typeof raw === "object" && "data" in raw) {
    const inner = (raw as { data?: unknown }).data;
    if (inner && typeof inner === "object" && ("_id" in inner || "id" in inner)) {
      return normalizeProject(inner as Project);
    }
  }
  return normalizeProject(raw as Project);
};

export type ProjectListQuery = {
  developerId?: string;
  /** Case-insensitive match on developer / builder name */
  developer?: string;
  location?: string;
  builder?: string;
  search?: string;
};

const CATALOG_PAGE_SIZE = 2000;
const MAX_CATALOG_PAGES = 30;

// Public APIs
export const getProjects = async (params?: ProjectListQuery) => {
  const qs = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        qs.set(k, String(v).trim());
      }
    });
  }

  const userSuppliedPagination = qs.has("page") || qs.has("limit");

  const fetchCatalogPage = async (page: number) =>
    withProjectFetchRetry(async () => {
      const q = new URLSearchParams(qs);
      if (!userSuppliedPagination) {
        q.set("page", String(page));
        q.set("limit", String(CATALOG_PAGE_SIZE));
      }
      const query = q.toString();
      const res = await apiClient.get(query ? `/projects?${query}` : "/projects");
      return res.data;
    });

  const first = await fetchCatalogPage(1);

  if (Array.isArray(first)) {
    return first.map(normalizeProject);
  }

  if (first && Array.isArray(first.data)) {
    let items = first.data.map(normalizeProject);

    if (!userSuppliedPagination) {
      const totalPages =
        typeof first.totalPages === "number" && first.totalPages > 0
          ? first.totalPages
          : typeof first.totalItems === "number" && first.totalItems > 0
            ? Math.ceil(first.totalItems / CATALOG_PAGE_SIZE) || 1
            : 1;

      const cap = Math.min(totalPages, MAX_CATALOG_PAGES);
      for (let p = 2; p <= cap; p++) {
        const body = await fetchCatalogPage(p);
        if (body && Array.isArray(body.data) && body.data.length > 0) {
          items = items.concat(body.data.map(normalizeProject));
        } else {
          break;
        }
      }
    }

    return items;
  }

  if (first && Array.isArray(first.projects)) {
    return first.projects.map(normalizeProject);
  }

  const maybeArray = first && typeof first === "object" ? (first as { results?: unknown; items?: unknown }) : null;
  if (maybeArray && Array.isArray(maybeArray.results)) {
    return (maybeArray.results as Project[]).map(normalizeProject);
  }
  if (maybeArray && Array.isArray(maybeArray.items)) {
    return (maybeArray.items as Project[]).map(normalizeProject);
  }

  return [];
};

export const getProjectById = async (id: string, options?: { cacheBust?: boolean }) => {
  const params: Record<string, string> = {};
  if (options?.cacheBust) {
    params._ = String(Date.now());
  }
  const res = await apiClient.get(`/project/${encodeURIComponent(id)}`, { params });
  return unwrapProjectPayload(res.data);
};

/** Admin: load any project (draft / unpublished) by id or slug. Public getProjectById only returns live listings. */
export const getAdminProjectById = async (id: string) => {
  const res = await apiClient.get(`/admin/project/${id}`);
  return unwrapProjectPayload(res.data);
};

// Admin APIs
export const getAdminProjects = async (
  page = 1,
  limit = 2000,
  search = "",
  workflowStatus = "",
  developerId = ""
) => {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search) query.append("search", search);
  if (workflowStatus) query.append("workflowStatus", workflowStatus);
  if (developerId) query.append("developerId", developerId);

  const res = await apiClient.get(`/admin/projects?${query.toString()}`);
  const body = res.data;
  if (body && Array.isArray(body.data)) {
    return { ...body, data: body.data.map(normalizeProject) };
  }
  return body;
};

export const createProject = async (payload: Partial<Project>) => {
  const res = await apiClient.post("/admin/project", prepareProjectForApi(payload));
  return unwrapProjectPayload(res.data);
};

export const updateProject = async (id: string, payload: Partial<Project>) => {
  const res = await apiClient.put(`/admin/project/${id}`, prepareProjectForApi(payload));
  return unwrapProjectPayload(res.data);
};

/** Admin: mark project published (live on site). */
export const publishProject = async (id: string, remarks?: string) => {
  const res = await apiClient.post(`/admin/project/${id}/publish`, remarks !== undefined ? { remarks } : {});
  return unwrapProjectPayload(res.data);
};

export const rejectProject = async (id: string, remarks?: string) => {
  const res = await apiClient.post(`/admin/project/${id}/reject`, remarks !== undefined ? { remarks } : {});
  return unwrapProjectPayload(res.data);
};

export const draftProject = async (id: string, remarks?: string) => {
  const res = await apiClient.post(`/admin/project/${id}/draft`, remarks !== undefined ? { remarks } : {});
  return unwrapProjectPayload(res.data);
};

/** Hide listing from public site without forcing draft/rejected workflow. */
export const unpublishProject = async (id: string, remarks?: string) => {
  const res = await apiClient.post(`/admin/project/${id}/unpublish`, remarks !== undefined ? { remarks } : {});
  return unwrapProjectPayload(res.data);
};

/** Enterprise CMS: flip `pageLayout.mode` to "blocks" and persist the current block layout as live. */
export const publishProjectLayout = async (id: string) => {
  const res = await apiClient.post(`/admin/project/${id}/layout/publish`);
  return unwrapProjectPayload(res.data);
};

/** Enterprise CMS: flip `pageLayout.mode` back to "legacy" (synthesized sections) without discarding saved blocks. */
export const rollbackProjectLayout = async (id: string) => {
  const res = await apiClient.post(`/admin/project/${id}/layout/rollback`);
  return unwrapProjectPayload(res.data);
};

export const deleteProject = async (id: string) => {
  const res = await apiClient.delete(`/admin/project/${id}`);
  return res.data;
};

export const cloneProject = async (id: string) => {
  const res = await apiClient.post(`/admin/project/${id}/clone`);
  return unwrapProjectPayload(res.data);
};

export const bulkPublishProjects = async (ids: string[]) => {
  const res = await apiClient.post("/admin/projects/bulk-publish", { ids });
  return res.data;
};

export const bulkArchiveProjects = async (ids: string[]) => {
  const res = await apiClient.post("/admin/projects/bulk-archive", { ids });
  return res.data;
};

export const bulkDeleteProjects = async (ids: string[]) => {
  const res = await apiClient.post("/admin/projects/bulk-delete", { ids });
  return res.data;
};

export const bulkExportProjects = async (ids: string[] = []) => {
  const res = await apiClient.post<{
    data: Project[];
    count: number;
    exportedAt?: string;
  }>("/admin/projects/bulk-export", { ids });
  return res.data;
};

export const bulkImportProjects = async (projects: Partial<Project>[]) => {
  const res = await apiClient.post("/admin/projects/bulk-import", { projects });
  return res.data;
};
