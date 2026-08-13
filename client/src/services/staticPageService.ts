import { apiClient } from "@/lib/apiClient";
import type { ContentBlock } from "@/cms/types";

export type StaticPageImage = {
  url: string;
  alt?: string;
  key?: string;
};

export type StaticPageContent = {
  title: string;
  subtitle: string;
  eyebrow: string;
  body: string;
  heroImageUrl: string;
  images: StaticPageImage[];
  ctaText: string;
  ctaLink: string;
  bookingTitle: string;
  bookingSubtitle: string;
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
  canonicalUrl: string;
  noindex: boolean;
};

export type StaticPageKey =
  | "about"
  | "why-propz"
  | "contact"
  | "privacy-policy"
  | "terms"
  | "disclaimer"
  | "thank-you"
  | "not-found";

export type StaticPageAdmin = {
  _id?: string;
  key: StaticPageKey;
  slug: string;
  label: string;
  path: string;
  status: "draft" | "published" | "archived";
  layoutMode: "simple" | "blocks";
  draft: StaticPageContent;
  published: StaticPageContent | null;
  draftBlocks: ContentBlock[];
  publishedBlocks: ContentBlock[] | null;
  draftUpdatedAt?: string | null;
  publishedAt?: string | null;
};

export type StaticPagePublic = {
  key: StaticPageKey;
  slug: string;
  label: string;
  path: string;
  status: string;
  layoutMode?: "simple" | "blocks";
  content: StaticPageContent;
  blocks?: ContentBlock[];
  publishedAt?: string | null;
  isDraftPreview?: boolean;
};

export async function listAdminStaticPages(): Promise<StaticPageAdmin[]> {
  const res = await apiClient.get<{ data: StaticPageAdmin[] }>("/admin/pages");
  return res.data.data || [];
}

export async function getAdminStaticPage(key: string): Promise<StaticPageAdmin> {
  const res = await apiClient.get<{ data: StaticPageAdmin }>(`/admin/pages/${key}`);
  return res.data.data;
}

export async function saveStaticPageDraft(
  key: string,
  draft: StaticPageContent,
  opts?: { layoutMode?: "simple" | "blocks"; draftBlocks?: ContentBlock[] },
): Promise<StaticPageAdmin> {
  const res = await apiClient.put<{ data: StaticPageAdmin }>(`/admin/pages/${key}/draft`, {
    draft,
    layoutMode: opts?.layoutMode,
    draftBlocks: opts?.draftBlocks,
  });
  return res.data.data;
}

export async function publishStaticPage(
  key: string,
  draft?: StaticPageContent,
  opts?: { layoutMode?: "simple" | "blocks"; draftBlocks?: ContentBlock[] },
): Promise<StaticPageAdmin> {
  const res = await apiClient.post<{ data: StaticPageAdmin }>(`/admin/pages/${key}/publish`, {
    draft,
    layoutMode: opts?.layoutMode,
    draftBlocks: opts?.draftBlocks,
  });
  return res.data.data;
}

export async function archiveStaticPage(key: string): Promise<StaticPageAdmin> {
  const res = await apiClient.post<{ data: StaticPageAdmin }>(`/admin/pages/${key}/archive`);
  return res.data.data;
}

export async function getPublicStaticPage(key: string): Promise<StaticPagePublic> {
  const res = await apiClient.get<{ data: StaticPagePublic }>(`/pages/${key}`);
  return res.data.data;
}

export async function getStaticPageDraftPreview(key: string): Promise<StaticPagePublic> {
  const res = await apiClient.get<{ data: StaticPagePublic }>(`/admin/pages/${key}/draft-preview`);
  return res.data.data;
}
