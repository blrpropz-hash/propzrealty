#!/usr/bin/env node
/**
 * Full pre-deploy audit — run after: cd client && npm run build
 * Usage: node scripts/pre-deploy-check.mjs [--live]
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "client/dist");
const ASSETS = path.join(DIST, "assets");
const CHECK_LIVE = process.argv.includes("--live");
const LIVE_ORIGIN = "https://propzrealty.in";

let errors = 0;
let warnings = 0;

function fail(msg) {
  console.error(`❌ ${msg}`);
  errors++;
}
function warn(msg) {
  console.warn(`⚠️  ${msg}`);
  warnings++;
}
function ok(msg) {
  console.log(`✅ ${msg}`);
}

async function countFiles(dir) {
  let n = 0;
  const walk = async (d) => {
    for (const ent of await fs.readdir(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) await walk(p);
      else n++;
    }
  };
  await walk(dir);
  return n;
}

async function listAssetFiles() {
  return (await fs.readdir(ASSETS)).filter((f) => !f.startsWith("."));
}

function extractImportsFromJs(content) {
  const imports = new Set();
  const re = /from\s*["']\.\/([^"']+)["']|import\s*["']\.\/([^"']+)["']/g;
  let m;
  while ((m = re.exec(content))) {
    imports.add((m[1] || m[2]).split("?")[0]);
  }
  return imports;
}

async function fetchHead(url) {
  try {
    const r = await fetch(url, { method: "HEAD", redirect: "follow" });
    const ct = (r.headers.get("content-type") || "").toLowerCase();
    const isHtml = ct.includes("text/html");
    return {
      status: r.status,
      ok: r.status === 200 && !isHtml,
      isHtml,
      ct,
    };
  } catch (e) {
    return { status: 0, ok: false, error: String(e) };
  }
}

async function main() {
  console.log("=== Propz pre-deploy check ===\n");

  // --- dist exists ---
  try {
    await fs.access(path.join(DIST, "index.html"));
  } catch {
    fail("client/dist missing — run: cd client && npm run build");
    process.exit(1);
  }

  const html = await fs.readFile(path.join(DIST, "index.html"), "utf8");

  if (html.includes("/src/main.tsx")) fail("index.html points to dev /src/main.tsx");
  else ok("index.html uses production bundles");

  if (html.includes("vendor-react") || html.includes("vendor-charts")) {
    warn("index.html still references split vendor-* chunks — use latest vite.config (single bundle)");
  } else ok("No split vendor-* preloads in index.html");

  const entryMatch = html.match(/src="(\/assets\/index-[^"]+\.js)"/);
  const cssMatch = html.match(/href="(\/assets\/index-[^"]+\.css)"/);
  if (!entryMatch) fail("Missing main JS script in index.html");
  if (!cssMatch) fail("Missing main CSS in index.html");

  const entryPath = path.join(DIST, entryMatch[1].replace(/^\//, ""));
  const cssPath = path.join(DIST, cssMatch[1].replace(/^\//, ""));

  try {
    await fs.access(entryPath);
    ok(`Entry JS exists: ${entryMatch[1]}`);
  } catch {
    fail(`Entry JS missing on disk: ${entryMatch[1]}`);
  }
  try {
    await fs.access(cssPath);
    ok(`Entry CSS exists: ${cssMatch[1]}`);
  } catch {
    fail(`Entry CSS missing: ${cssMatch[1]}`);
  }

  // --- assets folder ---
  const assetFiles = await listAssetFiles();
  const jsCount = assetFiles.filter((f) => f.endsWith(".js")).length;
  const singleBundle = jsCount === 1 && assetFiles.some((f) => /^index-.*\.js$/.test(f));
  if (singleBundle) {
    ok(`Single-bundle deploy: ${assetFiles.length} files in assets/ (one index-*.js)`);
  } else if (assetFiles.length < 50) {
    fail(`assets/ only has ${assetFiles.length} files (expected ~80+ or single index-*.js)`);
  } else {
    ok(`assets/ has ${assetFiles.length} files`);
  }
  if (singleBundle) {
    ok("Single JavaScript bundle (no vendor-* chunks to miss on upload)");
  } else if (jsCount < 40) {
    fail(`Too few .js files in assets/ (${jsCount})`);
  } else {
    ok(`${jsCount} JavaScript chunks in assets/`);
  }

  // --- entry imports resolve ---
  if (entryMatch) {
    const entryJs = await fs.readFile(entryPath, "utf8");
    const imports = extractImportsFromJs(entryJs);
    let missingImports = 0;
    for (const imp of imports) {
      const base = imp.replace(/\.js$/, "");
      const candidates = [`${imp}.js`, `${base}.js`, imp];
      const found = candidates.some((c) => assetFiles.includes(c));
      if (!found && imp.startsWith("index-")) {
        // sub-index chunks
      } else if (!found) {
        fail(`Entry imports missing file: ${imp}.js`);
        missingImports++;
      }
    }
    if (!missingImports) ok("All entry JS imports resolve in assets/");
  }

  // --- critical static files ---
  const requiredRoot = [
    ".htaccess",
    "favicon.png",
    "robots.txt",
    "floor-plan-placeholder.webp",
  ];
  for (const f of requiredRoot) {
    try {
      await fs.access(path.join(DIST, f));
      ok(f);
    } catch {
      fail(`Missing: ${f}`);
    }
  }

  // --- no service worker in dist ---
  try {
    await fs.access(path.join(DIST, "sw.js"));
    warn("sw.js present — delete on server after upload to avoid cache issues");
  } catch {
    ok("No sw.js in dist (good for Hostinger)");
  }

  // --- SEO + projects prerender ---
  const seoSample = "2-bhk-flats-in-bangalore/index.html";
  try {
    await fs.access(path.join(DIST, seoSample));
    ok(`SEO prerender: ${seoSample}`);
  } catch {
    fail(`Missing SEO page: ${seoSample}`);
  }

  try {
    await fs.access(path.join(DIST, "projects/index.html"));
    ok("projects/index.html prerender");
  } catch {
    fail("Missing projects/index.html");
  }

  const totalFiles = await countFiles(DIST);
  if (totalFiles < 200) warn(`dist only has ${totalFiles} files (expected ~240)`);
  else ok(`dist total: ${totalFiles} files`);

  // --- env baked into bundle ---
  const entryContent = await fs.readFile(entryPath, "utf8");
  if (
    !entryContent.includes("api.propzrealty.in") &&
    !entryContent.includes("propzrealty.in")
  ) {
    warn("API/site URL may not be baked in — check client/.env.production");
  } else ok("Production API/site URL present in JS bundle");

  // --- zip ---
  console.log("\n--- Packaging ---");
  const zipScript = path.join(ROOT, "scripts/package-dist-zip.mjs");
  if (spawnSync("node", [zipScript], { stdio: "inherit", cwd: ROOT }).status !== 0) {
    fail("Failed to create propz-full-deploy.zip");
  } else {
    const zipPath = path.join(ROOT, "propz-full-deploy.zip");
    const st = await fs.stat(zipPath);
    ok(`propz-full-deploy.zip (${(st.size / 1024 / 1024).toFixed(2)} MB)`);
  }

  // --- live check ---
  if (CHECK_LIVE) {
    console.log("\n--- Live site check ---");
    const liveHtml = await (await fetch(`${LIVE_ORIGIN}/`, { redirect: "follow" })).text();
    const liveEntry = liveHtml.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
    const distEntry = entryMatch?.[1];

    if (!liveEntry) fail("Live site: no entry script in index.html");
    else ok(`Live entry: ${liveEntry}`);

    if (liveEntry && distEntry && liveEntry !== distEntry) {
      warn(`Live uses ${liveEntry} but dist has ${distEntry} — re-upload full zip`);
    }

    const toCheck = [
      liveEntry || distEntry,
      cssMatch?.[1],
      "/assets/Index-D4N8bIC-.js",
    ].filter(Boolean);

    for (const p of toCheck) {
      const url = `${LIVE_ORIGIN}${p}`;
      const r = await fetchHead(url);
      if (r.ok) ok(`Live OK: ${p}`);
      else if (r.status === 200 && r.isHtml)
        fail(`Live returns HTML not file (missing): ${p}`);
      else fail(`Live ${r.status || "error"}: ${p}`);
    }

    // Probe every file listed in dist/assets against live
    const assetNames = await listAssetFiles();
    let liveMissing = 0;
    const sample = assetNames.slice(0, 12);
    for (const name of sample) {
      const r = await fetchHead(`${LIVE_ORIGIN}/assets/${name}`);
      if (!r.ok) liveMissing++;
    }
    if (liveMissing > 2) {
      fail(`${liveMissing}/${sample.length} sampled assets missing on live — upload propz-full-deploy.zip`);
    } else if (liveMissing) {
      warn(`${liveMissing} sampled assets missing on live`);
    } else ok("Sampled assets present on live server");

    const assetProbe = await fetchHead(`${LIVE_ORIGIN}/assets/`);
    if (assetProbe.status === 403 || assetProbe.status === 404) {
      /* directory listing disabled is OK */
    }

    const oldVendor = await fetchHead(`${LIVE_ORIGIN}/assets/vendor-react-mRd4a3i_.js`);
    if (oldVendor.status === 200) warn("Old vendor-react chunk still on server — upload full zip to replace");
  }

  console.log("\n=== Summary ===");
  if (errors) {
    console.error(`FAILED: ${errors} error(s), ${warnings} warning(s)`);
    process.exit(1);
  }
  console.log(`PASSED with ${warnings} warning(s).`);
  console.log("\nUpload ONLY: propz-full-deploy.zip");
  console.log("→ Hostinger public_html → Extract → files directly in public_html");
  console.log("→ Incognito test: https://propzrealty.in/");
}

main();
