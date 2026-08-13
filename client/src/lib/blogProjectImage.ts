import { processImageSrc } from "@/lib/imageUtils";
import { getProjectById } from "@/services/projectService";
import type { BlogPost } from "@/services/blogService";

const cache = new Map<string, string>();

export async function fetchBlogProjectImage(projectSlug: string): Promise<string> {
  const key = String(projectSlug || "").trim().toLowerCase();
  if (!key) return "";
  if (cache.has(key)) return cache.get(key) || "";

  try {
    const project = await getProjectById(key);
    const img = processImageSrc(project?.image) || "";
    cache.set(key, img);
    return img;
  } catch {
    cache.set(key, "");
    return "";
  }
}

export async function fetchBlogProjectImagesForPosts(posts: BlogPost[]): Promise<Record<string, string>> {
  const slugs = [...new Set(posts.map((p) => p.projectSlug).filter(Boolean))];
  const entries = await Promise.all(
    slugs.map(async (slug) => [slug, await fetchBlogProjectImage(slug)] as const),
  );
  return Object.fromEntries(entries);
}

export function blogPostImage(post: BlogPost, projectImage?: string): string {
  const fromProject = projectImage?.trim();
  if (fromProject) return fromProject;
  const featured = post.featuredImage?.trim();
  if (featured) return processImageSrc(featured) || featured;
  return "";
}
