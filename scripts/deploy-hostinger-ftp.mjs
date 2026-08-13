#!/usr/bin/env node
/**
 * Mirror client/dist → Hostinger public_html via FTP.
 *
 * 1. cp scripts/deploy.env.example .deploy.env
 * 2. Fill FTP_USER, FTP_PASS, FTP_HOST, FTP_REMOTE_DIR
 * 3. cd client && npm run build
 * 4. node scripts/deploy-hostinger-ftp.mjs
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "client/dist");
const ENV_PATH = path.join(ROOT, ".deploy.env");

async function loadEnv(file) {
  try {
    const raw = await fs.readFile(file, "utf8");
    const out = {};
    for (const line of raw.split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i < 1) continue;
      out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    }
    return out;
  } catch {
    return null;
  }
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

async function main() {
  const env = await loadEnv(ENV_PATH);
  if (!env?.FTP_HOST || !env?.FTP_USER || !env?.FTP_PASS) {
    console.error("❌ Missing .deploy.env — copy scripts/deploy.env.example to .deploy.env and set FTP_* values.");
    process.exit(1);
  }

  try {
    await fs.access(path.join(DIST, "index.html"));
  } catch {
    console.error("❌ Run: cd client && npm run build");
    process.exit(1);
  }

  const remote = env.FTP_REMOTE_DIR || "/public_html";
  const host = env.FTP_HOST;
  const user = env.FTP_USER;
  const pass = env.FTP_PASS;

  console.log(`📦 Deploying ${DIST} → ftp://${host}${remote}`);

  const lftp = spawnSync("which", ["lftp"], { encoding: "utf8" });
  if (lftp.status === 0 && lftp.stdout?.trim()) {
    const script = [
      `set ftp:ssl-allow true`,
      `set ssl:verify-certificate no`,
      `open -u ${user},${pass} ${host}`,
      `mirror -R --delete --parallel=4 "${DIST}" "${remote}"`,
      `bye`,
    ].join("; ");
    run("lftp", ["-e", script]);
    console.log("✅ FTP deploy finished (lftp mirror)");
    return;
  }

  const ncftp = spawnSync("which", ["ncftpput"], { encoding: "utf8" });
  if (ncftp.status === 0) {
    run("ncftpput", ["-R", "-u", user, "-p", pass, host, remote, DIST]);
    console.log("✅ FTP deploy finished (ncftpput)");
    return;
  }

  console.error("❌ Install lftp: brew install lftp");
  process.exit(1);
}

main();
