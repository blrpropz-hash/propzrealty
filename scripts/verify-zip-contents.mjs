#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { promises as fs } from "node:fs";

const zipPath = process.argv[2];
if (!zipPath) {
  console.error("Usage: node scripts/verify-zip-contents.mjs <path-to.zip>");
  process.exit(1);
}

const required = [
  "index.html",
  ".htaccess",
  "assets/",
  "favicon.png",
  "robots.txt",
  "floor-plan-placeholder.webp",
  "projects/index.html",
  "2-bhk-flats-in-bangalore/index.html",
  "developers/index.html",
  "DEPLOY_README.txt",
];

const r = spawnSync("unzip", ["-l", zipPath], { encoding: "utf8" });
if (r.status !== 0) {
  console.error("❌ Could not list zip:", r.stderr);
  process.exit(1);
}

const listing = r.stdout;
const fileCount = (listing.match(/^\s+\d+/gm) || []).length;
console.log(`Zip: ${zipPath}`);
console.log(`Entries: ~${fileCount}`);

let missing = 0;
for (const item of required) {
  const ok = listing.includes(item) || listing.includes(item.replace(/\/$/, ""));
  if (!ok) {
    console.error(`❌ Missing: ${item}`);
    missing++;
  } else {
    console.log(`✅ ${item}`);
  }
}

if (missing) process.exit(1);
console.log("\n✅ Full deploy zip looks complete.");
