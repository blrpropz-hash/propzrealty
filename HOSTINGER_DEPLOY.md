# Propz Realty — Hostinger deploy (complete guide)

**No FTP required.** Use **File Manager** only.

---

## One command before every upload

```bash
cd "/Users/amareshangadi/Desktop/propz-phase2 new ssr/client"
npm run deploy:full
```

This will:

1. Build production `dist/` (240 files)
2. Verify all files are correct
3. Create **`propz-full-deploy.zip`** in the project folder (~1.8 MB)

Only upload **`propz-full-deploy.zip`**. Do not use `propz-upload-minimal.zip`.

---

## Upload steps (copy exactly)

1. Log in to [Hostinger hPanel](https://hpanel.hostinger.com) → **File Manager**
2. Open **`public_html`**
3. **Optional but recommended:** delete old `assets` folder, `sw.js`, `workbox-*.js`
4. **Upload** `propz-full-deploy.zip`
5. **Right-click → Extract** (target: `public_html`)
6. **Verify** (see checklist below)
7. Test in **Incognito:** https://propzrealty.in/

Build uses `env.production.propzrealty.in.example` → `.env.production` (canonical URLs and API for **propzrealty.in**).

---

## Verification checklist (must pass)

In File Manager, inside **`public_html`** (not a subfolder):

| Item | Expected |
|------|----------|
| `index.html` | Present |
| `.htaccess` | Present |
| `assets/` | **Folder** with **80+ files** (mostly `.js`) |
| `favicon.png` | Present |
| `robots.txt` | Present |
| `DEPLOY_README.txt` | Present (after latest build) |
| `2-bhk-flats-in-bangalore/` | Folder with `index.html` |
| `projects/` | Folder with project SEO pages |

Open `DEPLOY_README.txt` on the server — it shows the exact entry JS filename for this build.

### Browser test

1. View source on https://propzrealty.in/
2. Find: `<script … src="/assets/index-XXXXX.js">`
3. Open that URL in a new tab — must show **JavaScript code**, not the homepage HTML
4. Homepage must show nav, projects, footer (not “Loading…” or “Site files incomplete”)

---

## Common mistakes (causes blank page)

| Mistake | Result |
|---------|--------|
| Only uploaded `index.html` | “Loading…” or error message |
| Uploaded **some** files from `assets/`, not the **whole folder** | Stuck on Loading |
| Extracted zip into `public_html/propz-full-deploy/` | Site broken — move files **up** one level |
| Old `sw.js` still on server | Cache / blank page — delete it |
| Did not hard-refresh after upload | Old broken files in browser cache |

---

## After deploy — API

Frontend uses **`https://api.propzrealty.in`** (set in `client/.env.production` before build).

Check API: https://api.propzrealty.in/api/health

---

## Re-run audit (optional)

```bash
cd "/Users/amareshangadi/Desktop/propz-phase2 new ssr"
node scripts/pre-deploy-check.mjs --live
```

Compares your Mac build with the live site.

---

## File map

```
Your Mac:
  propz-full-deploy.zip  ← upload this

Hostinger public_html/   ← extract here
  index.html
  .htaccess
  assets/               ← ALL ~86 files required
  favicon.png
  robots.txt
  projects/
  2-bhk-flats-in-bangalore/
  … (92 SEO folders)
```
