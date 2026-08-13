import { apiClient } from "@/lib/apiClient";
import fallbackPostsJson from "@/data/blog-posts.json";
import type { ContentBlock } from "@/cms/types";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  featuredImage: string;
  author: string;
  expertTitle?: string;
  projectSlug: string;
  projectUrl: string;
  isPublished?: boolean;
  publishedAt?: string;
  sortOrder?: number;
  /** Enterprise CMS opt-in — `content` stays the source of truth unless `bodyMode` is "blocks". */
  bodyMode?: "markdown" | "blocks";
  bodyBlocks?: ContentBlock[];
};

const FALLBACK_POSTS = (Array.isArray(fallbackPostsJson) ? fallbackPostsJson : []) as BlogPost[];

function publishedFallback(): BlogPost[] {
  return FALLBACK_POSTS.filter((p) => p.isPublished !== false);
}

function mergeWithFallback(apiPosts: BlogPost[]): BlogPost[] {
  if (apiPosts.length) return apiPosts;
  return publishedFallback();
}

export const getPublicBlogPosts = async (): Promise<BlogPost[]> => {
  try {
    const res = await apiClient.get<{ data: BlogPost[] }>("/blogs");
    return mergeWithFallback(res.data.data || []);
  } catch {
    return publishedFallback();
  }
};

export const getPublicBlogPostBySlug = async (slug: string): Promise<BlogPost | null> => {
  const key = String(slug || "").trim().toLowerCase();
  try {
    const res = await apiClient.get<{ data: BlogPost }>(`/blogs/${encodeURIComponent(key)}`);
    if (res.data.data) return res.data.data;
  } catch {
    /* use fallback */
  }
  return publishedFallback().find((p) => p.slug === key) || null;
};

export const getAdminBlogPosts = async (): Promise<BlogPost[]> => {
  const res = await apiClient.get<{ data: BlogPost[] }>("/admin/blogs");
  return res.data.data || [];
};

export const createAdminBlogPost = async (payload: Partial<BlogPost>) => {
  const res = await apiClient.post<{ data: BlogPost; message: string }>("/admin/blogs", payload);
  return res.data;
};

export const updateAdminBlogPost = async (slug: string, payload: Partial<BlogPost>) => {
  const res = await apiClient.put<{ data: BlogPost; message: string }>(
    `/admin/blogs/${encodeURIComponent(slug)}`,
    payload,
  );
  return res.data;
};

export const deleteAdminBlogPost = async (slug: string) => {
  const res = await apiClient.delete<{ message: string }>(`/admin/blogs/${encodeURIComponent(slug)}`);
  return res.data;
};

export const seedDefaultAdminBlogPosts = async () => {
  const res = await apiClient.post<{ message: string; created: number; updated: number }>(
    "/admin/blogs/seed-defaults",
  );
  return res.data;
};
