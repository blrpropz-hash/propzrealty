/**
 * Writes client/src/data/blog-posts.json — bundled fallback when API has no posts yet.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildDefaultBlogPosts } = require("../server/lib/defaultBlogPosts.js");

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../client/src/data/blog-posts.json");

const posts = buildDefaultBlogPosts().map((post) => ({
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  content: post.content,
  seoTitle: post.seoTitle,
  seoDescription: post.seoDescription,
  seoKeywords: post.seoKeywords,
  featuredImage: post.featuredImage || "",
  author: post.author,
  expertTitle: post.expertTitle || "",
  projectSlug: post.projectSlug || "",
  projectUrl: post.projectUrl || "",
  isPublished: true,
  publishedAt: new Date().toISOString(),
  sortOrder: post.sortOrder ?? 0,
}));

writeFileSync(OUT, `${JSON.stringify(posts, null, 2)}\n`, "utf8");
console.log(`Wrote ${posts.length} blog posts → ${OUT}`);
