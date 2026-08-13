#!/usr/bin/env node
/** Writes dist/DEPLOY_README.txt — checklist for Hostinger File Manager */
import { promises as fs } from "node:fs";
import path from "node:path";

const DIST = path.resolve(process.cwd(), "dist");
const ASSETS = path.join(DIST, "assets");

async function main() {
  const html = await fs.readFile(path.join(DIST, "index.html"), "utf8");
  const entry = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1] || "?";
  const css = html.match(/href="(\/assets\/index-[^"]+\.css)"/)?.[1] || "?";
  const assets = (await fs.readdir(ASSETS)).filter((f) => f.endsWith(".js"));
  const built = new Date().toISOString();

  const text = `Propz Realty — deploy package
Built: ${built}
Entry JS: ${entry}
Entry CSS: ${css}
Assets folder: ${assets.length} JavaScript files (+ images/css)

UPLOAD (Hostinger File Manager, no FTP):
1. Upload propz-full-deploy.zip to public_html
2. Extract IN public_html (not in a subfolder)
3. Confirm public_html/assets/ has ${assets.length}+ files
4. Delete sw.js and workbox-*.js if still present
5. Open https://propzrealty.in/ in Incognito

WRONG: only index.html without assets/
WRONG: files inside public_html/some-subfolder/
`;

  await fs.writeFile(path.join(DIST, "DEPLOY_README.txt"), text);
  console.log("[deploy-manifest] Wrote dist/DEPLOY_README.txt");
}

main();
