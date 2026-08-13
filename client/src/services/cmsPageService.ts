import { apiClient } from "@/lib/apiClient";
import type { ContentBlock } from "@/cms/types";

export type CmsPageSeo = {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  canonicalUrl?: string;
  noindex?: boolean;
};

export type CmsPageVersion = {
  blocks: ContentBlock[];
  seo: CmsPageSeo;
};

export type CmsPageTemplate = "blank" | "marketing" | "legal";
export type CmsPageStatus = "draft" | "published" | "archived";

/** Admin — full document including draft + published snapshots. Mirrors `server/models/CmsPage.js`. */
export type CmsPage = {
  _id: string;
  slug: string;
  key: string;
  label: string;
  status: CmsPageStatus;
  template: CmsPageTemplate;
  draft: CmsPageVersion;
  published: CmsPageVersion | null;
  draftUpdatedAt?: string | null;
  publishedAt?: string | null;
  revisionCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

/** Public — published content only (or `not-published`). */
export type PublicCmsPage = {
  slug: string;
  key: string;
  label: string;
  template: CmsPageTemplate;
  status: "published" | "not-published";
  blocks: ContentBlock[];
  seo: CmsPageSeo;
  publishedAt?: string | null;
};

export async function listAdminCmsPages(): Promise<CmsPage[]> {
  const res = await apiClient.get<{ data: CmsPage[] }>("/admin/cms-pages");
  return res.data.data || [];
}

export async function getAdminCmsPage(id: string): Promise<CmsPage> {
  const res = await apiClient.get<{ data: CmsPage }>(`/admin/cms-pages/${encodeURIComponent(id)}`);
  return res.data.data;
}

export async function createCmsPage(payload: {
  label: string;
  slug?: string;
  key?: string;
  template?: CmsPageTemplate;
  draft?: Partial<CmsPageVersion>;
}): Promise<CmsPage> {
  const res = await apiClient.post<{ data: CmsPage }>("/admin/cms-pages", payload);
  return res.data.data;
}

export async function updateCmsPage(
  id: string,
  payload: Partial<{
    label: string;
    slug: string;
    key: string;
    template: CmsPageTemplate;
    draft: Partial<CmsPageVersion>;
    status: "draft" | "archived";
  }>,
): Promise<CmsPage> {
  const res = await apiClient.put<{ data: CmsPage }>(`/admin/cms-pages/${encodeURIComponent(id)}`, payload);
  return res.data.data;
}

export async function deleteCmsPage(id: string): Promise<void> {
  await apiClient.delete(`/admin/cms-pages/${encodeURIComponent(id)}`);
}

/** Publishes the page. Pass `draft` to save-and-publish those edits in one call; omit to publish the already-saved draft. */
export async function publishCmsPage(id: string, draft?: Partial<CmsPageVersion>): Promise<CmsPage> {
  const res = await apiClient.post<{ data: CmsPage }>(
    `/admin/cms-pages/${encodeURIComponent(id)}/publish`,
    draft ? { draft } : undefined,
  );
  return res.data.data;
}

/** Archives the page (hides it from `/p/:slug`). Set status back to "draft" via `updateCmsPage` to restore. */
export async function archiveCmsPage(id: string): Promise<CmsPage> {
  const res = await apiClient.post<{ data: CmsPage }>(`/admin/cms-pages/${encodeURIComponent(id)}/archive`);
  return res.data.data;
}

/** Public — resolves a published CMS page by slug for `/p/:slug`. 404s (or CMS-pages flag off) return null. */
export async function getPublicCmsPage(slug: string): Promise<PublicCmsPage | null> {
  try {
    const res = await apiClient.get<{ data: PublicCmsPage }>(`/cms-pages/${encodeURIComponent(slug)}`);
    return res.data.data;
  } catch {
    return null;
  }
}
