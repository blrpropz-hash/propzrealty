#!/usr/bin/env node
/**
 * Run after `cd client && npm run build` — fails if dist is not safe to upload.
 * Usage: node scripts/verify-dist.mjs
 */
import { promises as fs } from "node:fs";
import path from "node:path";

// Invoked from client/ after vite build (cwd = client)
const DIST = path.resolve(process.cwd(), "dist");
const INDEX = path.join(DIST, "index.html");
const ASSETS = path.join(DIST, "assets");

async function main() {
  let html;
  try {
    html = await fs.readFile(INDEX, "utf8");
  } catch {
    console.error("❌ Missing dist/index.html — run: cd client && npm run build");
    process.exit(1);
  }

  if (html.includes("/src/main.tsx")) {
    console.error("❌ dist/index.html still points at /src/main.tsx (dev build). Upload only after npm run build.");
    process.exit(1);
  }

  const jsRefs = new Set();
  for (const m of html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)) {
    jsRefs.add(m[1]);
  }
  if (!jsRefs.size) {
    console.error("❌ dist/index.html has no /assets/*.js references.");
    process.exit(1);
  }

  for (const ref of jsRefs) {
    try {
      await fs.access(path.join(DIST, ref.replace(/^\//, "")));
    } catch {
      console.error(`❌ JS bundle missing on disk: ${ref}`);
      process.exit(1);
    }
  }

  let assetFiles = [];
  try {
    assetFiles = await fs.readdir(ASSETS);
  } catch {
    console.error("❌ Missing dist/assets/ folder.");
    process.exit(1);
  }

  const jsOnDisk = assetFiles.filter((f) => f.endsWith(".js"));
  if (jsOnDisk.length < jsRefs.size) {
    console.error(
      `❌ assets/ has ${jsOnDisk.length} JS files but index.html references ${jsRefs.size}. Re-run build and upload entire dist.`,
    );
    process.exit(1);
  }

  const entry = [...jsRefs].find((r) => /\/index-[^/]+\.js$/.test(r)) || [...jsRefs][0];
  const vendorChunks = [...jsRefs].filter((r) => /vendor-/.test(r));

  for (const hero of [
    "hero/hero-bg-960.webp",
    "hero/hero-bg-1280.webp",
    "hero/hero-bg-960.jpg",
    "hero/hero-bg-1280.jpg",
  ]) {
    try {
      await fs.access(path.join(DIST, hero));
    } catch {
      console.error(`❌ Missing ${hero} — required for homepage LCP preload.`);
      process.exit(1);
    }
  }

  console.log("✅ dist looks ready to deploy");
  console.log(`   Entry: ${entry}`);
  console.log(`   JS chunks referenced in index.html: ${jsRefs.size}`);
  console.log(`   Vendor preloads: ${vendorChunks.length}`);
  console.log(`   Assets: ${assetFiles.length} files in dist/assets/`);
  console.log("   Upload everything INSIDE client/dist/ to public_html (not the dist folder itself).");
}

main();
