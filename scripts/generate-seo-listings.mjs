/**
 * Generates client/src/data/seo-listings.json for SEO landing pages + sitemap.
 * Prefers published listings from the API; falls back to built-in defaults.
 * Run: node scripts/generate-seo-listings.mjs
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildDefaultSeoListings } = require("../server/lib/defaultSeoListings.js");

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../client/src/data/seo-listings.json");

const API_BASE = String(
  process.env.VITE_API_URL || process.env.API_URL || "https://api.propzrealty.in",
).replace(/\/+$/, "");

async function fetchFromApi() {
  try {
    const res = await fetch(`${API_BASE}/api/seo-listings`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const rows = Array.isArray(json?.data) ? json.data : null;
    if (!rows?.length) return null;
    return rows.map((entry) => ({
      slug: entry.slug,
      bhk: entry.bhk ?? null,
      propertyType: entry.propertyType,
      areaSlug: entry.areaSlug ?? null,
      areaLabel: entry.areaLabel ?? null,
      title: entry.title,
      description: entry.description,
      h1: entry.h1,
      intro: entry.intro,
      canonicalUrl: entry.canonicalUrl,
      featured: Boolean(entry.featured),
    }));
  } catch {
    return null;
  }
}

const listings = (await fetchFromApi()) || buildDefaultSeoListings().map((entry) => ({
  slug: entry.slug,
  bhk: entry.bhk ?? null,
  propertyType: entry.propertyType,
  areaSlug: entry.areaSlug ?? null,
  areaLabel: entry.areaLabel ?? null,
  title: entry.title,
  description: entry.description,
  h1: entry.h1,
  intro: entry.intro,
  canonicalUrl: entry.canonicalUrl,
  featured: Boolean(entry.featured),
}));

writeFileSync(OUT, `${JSON.stringify(listings, null, 2)}\n`, "utf8");
console.log(`Wrote ${listings.length} SEO listings → ${OUT}`);
