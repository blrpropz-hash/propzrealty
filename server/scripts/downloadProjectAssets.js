/**
 * Copies or downloads project image binaries into client/public/static/projects/
 * (no remote URLs stored in Mongo — only filenames; this script materializes the files).
 *
 * Option A — copy from a local folder that already has the images (e.g. from another clone):
 *   PROJECT_ASSET_SOURCE_DIR=/path/to/folder/with/all/images npm run download:assets
 *
 * Option B — download each file from a base URL (trailing slash optional):
 *   PROJECT_ASSET_BASE_URL=https://propzrealty.in/assets/projects/ npm run download:assets
 *
 * If neither PROJECT_ASSET_SOURCE_DIR nor PROJECT_ASSET_BASE_URL is set, defaults to
 * https://propzrealty.in/assets/projects/ (same listing as https://propzrealty.in/projects).
 *
 * Overwrite existing files:
 *   FORCE_DOWNLOAD=1 npm run download:assets
 */
require('../config/loadEnv');

const DEFAULT_ASSET_BASE_URL = 'https://propzrealty.in/assets/projects/';

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { seedProjects } = require('./seedProjectsData');

const OUT_DIR = path.join(__dirname, '../../client/public/static/projects');

function collectFilenames() {
  const set = new Set();
  for (const p of seedProjects) {
    if (typeof p.image === 'string' && p.image.trim()) set.add(p.image.trim());
    if (Array.isArray(p.gallery)) {
      for (const g of p.gallery) {
        if (typeof g === 'string' && g.trim()) set.add(g.trim());
      }
    }
  }
  return [...set].sort();
}

function fetchBuffer(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    lib
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          fetchBuffer(new URL(res.headers.location, url).href).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      })
      .on('error', reject);
  });
}

async function main() {
  const sourceDir = process.env.PROJECT_ASSET_SOURCE_DIR
    ? path.resolve(process.env.PROJECT_ASSET_SOURCE_DIR)
    : '';
  let baseUrl = process.env.PROJECT_ASSET_BASE_URL || '';
  if (!sourceDir && !baseUrl) {
    baseUrl = DEFAULT_ASSET_BASE_URL;
    console.log(`Using default PROJECT_ASSET_BASE_URL=${baseUrl}`);
  }
  if (baseUrl && !baseUrl.endsWith('/')) baseUrl += '/';

  const names = collectFilenames();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const force = ['1', 'true', 'yes'].includes(String(process.env.FORCE_DOWNLOAD || '').toLowerCase());
  let ok = 0;
  let skipped = 0;

  for (const name of names) {
    const dest = path.join(OUT_DIR, name);
    if (fs.existsSync(dest) && !force) {
      console.log(`skip (exists): ${name}`);
      skipped += 1;
      continue;
    }

    if (sourceDir) {
      const src = path.join(sourceDir, name);
      if (!fs.existsSync(src)) {
        throw new Error(`Missing source file: ${src}`);
      }
      fs.copyFileSync(src, dest);
      console.log(`copied: ${name}`);
    } else {
      const url = new URL(name, baseUrl).href;
      const buf = await fetchBuffer(url);
      fs.writeFileSync(dest, buf);
      console.log(`downloaded: ${name}`);
    }
    ok += 1;
  }

  console.log(`Done: ${ok} written, ${skipped} skipped (${names.length} unique filenames). Output: ${OUT_DIR}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
