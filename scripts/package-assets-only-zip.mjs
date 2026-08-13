#!/usr/bin/env node
/** Zip ONLY the complete assets/ folder — use if index.html is OK but vendors 404 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { promises as fs } from "node:fs";

const ROOT = path.resolve(import.meta.dirname, "..");
const ASSETS = path.join(ROOT, "client/dist/assets");
const OUT = path.join(ROOT, "propz-assets-only.zip");

async function main() {
  const files = await fs.readdir(ASSETS);
  if (files.length < 50) {
    console.error("❌ assets/ too small — run: cd client && npm run build");
    process.exit(1);
  }
  await fs.rm(OUT, { force: true });
  if (spawnSync("zip", ["-r", OUT, "assets"], { cwd: path.join(ROOT, "client/dist"), stdio: "inherit" }).status !== 0) {
    process.exit(1);
  }
  const st = await fs.stat(OUT);
  console.log(`✅ ${OUT} (${(st.size / 1024 / 1024).toFixed(2)} MB, ${files.length} files)`);
  console.log("   Extract into public_html → must merge with existing index.html");
}

main();
