import type { BlogPost } from "@/services/blogService";
import { blogPostImage } from "@/lib/blogProjectImage";

export function blogFeaturedImage(post: BlogPost, projectImage?: string): string {
  return blogPostImage(post, projectImage);
}

export function blogCardImage(post: BlogPost, projectImage?: string): string {
  return blogPostImage(post, projectImage);
}
