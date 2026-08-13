#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { promises as fs } from "node:fs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "client/dist");
const OUT = path.join(ROOT, "propz-full-deploy.zip");

async function main() {
  await fs.access(path.join(DIST, "index.html"));
  const files = await fs.readdir(DIST);
  const seoDirs = files.filter((f) => f.includes("bhk") || f === "villas-in-bangalore");
  if (seoDirs.length < 10) {
    console.error("❌ dist looks incomplete — run: cd client && npm run build");
    process.exit(1);
  }

  await fs.rm(OUT, { force: true });
  if (spawnSync("zip", ["-r", OUT, "."], { cwd: DIST, stdio: "inherit" }).status !== 0) {
    process.exit(1);
  }

  const verify = spawnSync("node", [path.join(ROOT, "scripts/verify-zip-contents.mjs"), OUT], {
    stdio: "inherit",
  });
  if (verify.status !== 0) process.exit(1);

  const st = await fs.stat(OUT);
  const distCount = await countFiles(DIST);
  console.log(`\n✅ ${OUT}`);
  console.log(`   Size: ${(st.size / 1024 / 1024).toFixed(2)} MB | ${distCount} files from dist/`);
  console.log("   Includes: assets, SEO pages, projects/, favicon, robots.txt, .htaccess");
  console.log("   Hostinger: upload to public_html → Extract → files must be IN public_html (not in a subfolder)");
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

main();
