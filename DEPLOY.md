# Deploy Propz: `propzrealty.com` + `api.propzrealty.com`

## Why projects / OTP / admin were “not working”

1. **Wrong API URL** — The production build must know the API origin.  
   Set `VITE_API_URL` **before** `npm run build` (see `client/.env.production`).  
   If it’s missing, the app may call the **static site host** instead of `api.*`, so `/api/projects` never returns your DB.

2. **CORS** — In production, `server` **requires** `CORS_ORIGIN` to list your exact frontend origins (comma-separated).

3. **MongoDB** — `MONGO_URI` must point to a reachable cluster (Atlas IP allowlist: `0.0.0.0/0` or your VPS IP).

4. **Published projects** — Public catalog only shows projects that are **approved** (or legacy without draft) **and** **published**. Seed or publish from admin.

---

## 1. Server (`api.propzrealty.com`)

Environment variables (e.g. `server/.env` on the VPS):

| Variable | Example |
|----------|---------|
| `NODE_ENV` | `production` |
| `PORT` | `5000` |
| `MONGO_URI` | `mongodb+srv://...` |
| `JWT_SECRET` | 32+ random chars |
| `CORS_ORIGIN` | `https://propzrealty.com,https://www.propzrealty.com` |
| `TRUST_PROXY` | `1` (behind Nginx) |
| `FIREBASE_*` | Firebase Admin (for OTP verify) |
| `ALLOW_DEV_OTP` | `false` |
| `BYPASS_OTP` | `false` |

Start the API (PM2 example):

```bash
cd /path/to/propz-phase2/server
npm ci --omit=dev
pm2 start server.js --name propz-api
pm2 save
```

Point **DNS** `A` record for `api` to your VPS IP.  
Use Nginx + Certbot (see `deploy/nginx.propzrealty.example.conf`) to terminate TLS and proxy to `127.0.0.1:5000`.

**Health check:** `https://api.propzrealty.com/api/health`  
**DB check:** `https://api.propzrealty.com/api/status`

---

## 2. Frontend (`propzrealty.com`)

1. Edit **`client/.env.production`** if your API host is not `https://api.propzrealty.com` (no trailing slash).

2. Build:

   ```bash
   cd client
   npm ci
   npm run build
   ```

3. Upload **`client/dist`** contents to your web root (or `root` in Nginx).

4. **Firebase console** → Authentication → Settings → **Authorized domains**: add `propzrealty.com` and `www.propzrealty.com`.

---

## 3. Admin panel

- URL: `https://propzrealty.com/admin/login`  
- Uses the same `VITE_API_URL` as the rest of the SPA (no extra config).  
- **Admin** users sign in with **email + password** (backend allows admin password login in production).

---

## 4. OTP (mobile login)

- Requires **Firebase Web** config in the client (`VITE_FIREBASE_*` in `.env` / `.env.local` for local dev).  
- Requires **Firebase Admin** on the server for `/api/otp/verify-firebase`.  
- Production: **never** enable `ALLOW_DEV_OTP` or `BYPASS_OTP`.

---

## 5. Seed data (if the catalog is empty)

```bash
cd server
node scripts/seedAdmin.js    # admin user (if needed)
node scripts/seedProjects.js   # sample projects (adjust as needed)
```

Then in **Admin → Projects**, ensure listings are **published** and not stuck in **draft** if your workflow uses drafts.

---

## 6. Quick verification checklist

- [ ] `curl -sS https://api.propzrealty.com/api/health` → JSON OK  
- [ ] `curl -sS "https://api.propzrealty.com/api/projects?page=1&limit=5"` → data or `[]`  
- [ ] Browser network tab on `propzrealty.com`: XHR goes to **`api.propzrealty.com`**, not 404 on the static host  
- [ ] OTP login completes after Firebase domains are added  
