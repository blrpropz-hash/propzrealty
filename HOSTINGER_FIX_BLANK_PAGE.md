# Upload Propz site to Hostinger (no FTP)

## Use the FULL zip (not minimal)

| File | What it has |
|------|-------------|
| **`propz-full-deploy.zip`** ✅ | Everything (~241 files): `assets/`, 92 SEO pages, `projects/`, favicon, robots.txt, `.htaccess` |
| `propz-upload-minimal.zip` ⚠️ | Only homepage shell — **missing SEO pages, projects HTML, images** |

### Build the full zip on your Mac

```bash
cd "/Users/amareshangadi/Desktop/propz-phase2 new ssr/client"
npm run deploy:full
```

Creates: **`propz-full-deploy.zip`** in the project folder (~1.8 MB).

---

## Hostinger File Manager steps

1. hPanel → **File Manager** → **`public_html`**
2. **Delete** old broken upload folders (optional but recommended):
   - old `assets/` (select folder → Delete)
   - `sw.js`, `workbox-*.js` if present
3. **Upload** `propz-full-deploy.zip`
4. **Right-click → Extract** (into `public_html`)
5. **Critical:** After extract, you must see **directly inside `public_html`**:
   - `index.html`
   - `assets/` (folder with ~87 `.js` files)
   - `favicon.png`
   - `robots.txt`
   - `projects/` folder
   - Many folders like `2-bhk-flats-in-bangalore/`

**Wrong:** files inside `public_html/propz-full-deploy/` — move everything **up** one level.

6. Test in **Incognito**: https://propzrealty.in/

---

## Quick checks

| URL | Expected |
|-----|----------|
| https://propzrealty.in/ | Homepage with projects |
| https://propzrealty.in/assets/index-CLnPdrAL.js | JavaScript (download or code), not HTML homepage |
| https://propzrealty.in/2-bhk-flats-in-bangalore | SEO listing page, not 404 |

---

## “Site files incomplete” message

That only means `assets/` was missing when `index.html` loaded. After full zip extract + hard refresh (`Cmd+Shift+R`), it should disappear.
