#!/usr/bin/env node
/**
 * SMALL zip — only index + assets + .htaccess (no SEO folders).
 * Prefer: npm run deploy:full → propz-full-deploy.zip
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { promises as fs } from "node:fs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "client/dist");
const OUT = path.join(ROOT, "propz-upload-minimal.zip");

async function main() {
  for (const f of ["index.html", "assets", ".htaccess"]) {
    await fs.access(path.join(DIST, f));
  }
  const tmp = path.join(ROOT, ".upload-staging");
  await fs.rm(tmp, { recursive: true, force: true });
  await fs.mkdir(tmp, { recursive: true });
  await fs.cp(path.join(DIST, "index.html"), path.join(tmp, "index.html"));
  await fs.cp(path.join(DIST, ".htaccess"), path.join(tmp, ".htaccess"));
  await fs.cp(path.join(DIST, "assets"), path.join(tmp, "assets"), { recursive: true });

  if (spawnSync("zip", ["-r", OUT, "."], { cwd: tmp, stdio: "inherit" }).status !== 0) {
    process.exit(1);
  }
  await fs.rm(tmp, { recursive: true, force: true });
  const st = await fs.stat(OUT);
  console.log(`✅ ${OUT} (${(st.size / 1024 / 1024).toFixed(2)} MB)`);
  console.warn("⚠️  MINIMAL ONLY — no SEO pages, projects prerender, favicon extras.");
  console.log("   For full site use: cd client && npm run deploy:full");
}

main();
