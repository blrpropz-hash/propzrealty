/**
 * Generates client/public/llms.txt from live API data (projects, SEO pages, blog).
 * Falls back to bundled JSON defaults when the API is unreachable.
 * Run: node scripts/generate-llms-txt.mjs
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildLlmsTxt } = require("../server/lib/buildLlmsTxt.js");

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../client/public/llms.txt");
const SEO_JSON = join(__dirname, "../client/src/data/seo-listings.json");
const BLOG_JSON = join(__dirname, "../client/src/data/blog-posts.json");

const SITE_ORIGIN = String(
  process.env.VITE_SITE_ORIGIN ||
    process.env.SITE_URL ||
    process.env.VITE_PUBLIC_URL ||
    "https://propzrealty.in",
).replace(/\/+$/, "");

const API_BASE = String(
  process.env.VITE_API_URL || process.env.API_URL || "https://api.propzrealty.in",
).replace(/\/+$/, "");

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  return res.json();
}

async function fetchProjects() {
  const json = await fetchJson(`${API_BASE}/api/projects?limit=2000&page=1`);
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  return null;
}

async function fetchSeoListings() {
  const json = await fetchJson(`${API_BASE}/api/seo-listings`);
  if (Array.isArray(json?.data) && json.data.length) return json.data;
  try {
    const { readFileSync } = await import("node:fs");
    const rows = JSON.parse(readFileSync(SEO_JSON, "utf8"));
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

async function fetchBlogPosts() {
  const json = await fetchJson(`${API_BASE}/api/blogs`);
  if (Array.isArray(json?.data) && json.data.length) return json.data;
  try {
    const { readFileSync } = await import("node:fs");
    const rows = JSON.parse(readFileSync(BLOG_JSON, "utf8"));
    return Array.isArray(rows) ? rows.filter((row) => row.isPublished !== false) : null;
  } catch {
    return null;
  }
}

const [projects, seoListings, blogPosts] = await Promise.all([
  fetchProjects(),
  fetchSeoListings(),
  fetchBlogPosts(),
]);

if (!projects?.length) {
  console.warn("⚠️  No projects from API — llms.txt will omit project listings until API is reachable.");
}

const content = buildLlmsTxt({
  siteOrigin: SITE_ORIGIN,
  projects: projects || [],
  seoListings: seoListings || [],
  blogPosts: blogPosts || [],
  generatedAt: new Date().toISOString(),
});

writeFileSync(OUT, content, "utf8");
console.log(
  `Wrote llms.txt → ${OUT} (${projects?.length || 0} projects, ${seoListings?.length || 0} SEO pages, ${blogPosts?.length || 0} blog posts)`,
);
