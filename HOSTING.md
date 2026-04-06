# Complete hosting reference — `propzrealty.com` + `api.propzrealty.com`

This document explains **everything in one place**: what each part does, what to configure, and what the server **rejects** if wrong.

---

## 1. Big picture

```
Visitor browser
    │
    ├─► https://propzrealty.com          → Static files (React build: client/dist)
    │       HTML, JS, CSS — no database here
    │
    └─► https://api.propzrealty.com      → Node.js (this repo: server/)
            /api/projects, /api/auth, /api/otp, /api/admin, …
            Talks to MongoDB, Firebase Admin, JWT, file uploads under /uploads
```

- The **website** does **not** contain your database. It only **calls** the API.
- The **API** must allow the website origin in **CORS** (`CORS_ORIGIN`).
- The **built website** must know the API URL via **`VITE_API_URL`** at **build time** (`client/.env.production`).

---

## 2. DNS (at your domain registrar / Hostinger)

| Type | Host / Name | Value | Purpose |
|------|-------------|-------|---------|
| A | `@` | VPS or hosting IP | `propzrealty.com` |
| A | `www` | same IP or CNAME to apex | `www.propzrealty.com` |
| A | `api` | VPS IP where Node runs | `api.propzrealty.com` |

SSL (HTTPS) is usually **Let’s Encrypt / Certbot** on a VPS, or your host’s “SSL” button.

---

## 3. Frontend (`propzrealty.com`)

### 3.1 Build (on your computer or CI)

1. **`client/.env.production`** must contain (no trailing slash, no `/api` suffix):

   ```env
   VITE_API_URL=https://api.propzrealty.com
   ```

2. Optional — Firebase **web** keys (if you don’t rely on fallbacks in code):

   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_FIREBASE_MEASUREMENT_ID=...
   ```

3. Build:

   ```bash
   cd client
   npm ci
   npm run build
   ```

4. Upload **everything inside** `client/dist/` to the document root for `propzrealty.com`.

### 3.2 Firebase Console (required for phone OTP)

**Authentication → Settings → Authorized domains** — add:

- `propzrealty.com`
- `www.propzrealty.com`
- `localhost` (for local dev only)

---

## 4. Backend (`api.propzrealty.com`)

### 4.1 Deploy the code

- Copy or `git clone` this repo on the server.
- Work in the **`server/`** folder.
- Install: `npm ci --omit=dev`
- Start: `node server.js` or **PM2**: `pm2 start server.js --name propz-api`

### 4.2 Reverse proxy (Nginx example)

- Listen `443` for `api.propzrealty.com`
- `proxy_pass http://127.0.0.1:5000` (or whatever `PORT` is)
- See `deploy/nginx.propzrealty.example.conf` in this repo

Set on the server:

```env
TRUST_PROXY=1
```

So Express sees correct client IP / HTTPS (needed for rate limits and cookies if you add them later).

---

## 5. Server environment variables (complete list)

Use **`server/.env`** on the machine (never commit real secrets to Git).

### Required for production startup

| Variable | Production value | Notes |
|----------|------------------|--------|
| `NODE_ENV` | `production` | Must be `production` for live. |
| `JWT_SECRET` | Random string, **≥ 32 characters** | **Cannot** be: `changeme`, `secret`, `change_me_to_a_long_random_string`, or `your-super-secret-jwt-key-change-this-in-production-123456`. |
| `MONGO_URI` | `mongodb+srv://...` or `mongodb://...` | Must be reachable from the server (Atlas: allow IP `0.0.0.0/0` or your VPS IP). |
| `CORS_ORIGIN` | `https://propzrealty.com,https://www.propzrealty.com` | Exact origins of the **browser page** (comma-separated, spaces trimmed). **Not** the API URL. |

### Strongly recommended

| Variable | Example | Notes |
|----------|---------|--------|
| `PORT` | `5000` | Must match Nginx `proxy_pass`. |
| `TRUST_PROXY` | `1` | Behind Nginx / load balancer. |
| `ALLOW_DEV_OTP` | `false` | **Must be false or unset in production** — server **exits** if `true` when `NODE_ENV=production`. |
| `BYPASS_OTP` | `false` | **Must be false in production** — same as above. |
| `ADMIN_RESET_PASSWORD` | `false` | **Must be false in production**. |

### Firebase Admin (required for `/api/otp/verify-firebase` — real SMS OTP)

| Variable | Notes |
|----------|--------|
| `FIREBASE_PROJECT_ID` | From Firebase project settings |
| `FIREBASE_CLIENT_EMAIL` | Service account email |
| `FIREBASE_PRIVATE_KEY` | Full key, newlines as `\n` inside quotes: `"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"` |

### Optional / features

| Variable | Purpose |
|----------|---------|
| `CORS_ORIGIN` | Already covered — **required** in production (see `server/config/env.js`). |
| `DEV_DUMMY_OTP` | Only for dev dummy OTP code with `ALLOW_DEV_OTP` — not for production SMS. |
| `DISABLE_PASSWORD_AUTH` | Non-production: set `true` to block email/password register/login (production blocks customer password auth by default in code). |
| `ANTHROPIC_API_KEY` | Only if you use SEO/brochure AI features that call Claude. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `ADMIN_PHONE` | Used by **`node scripts/seedAdmin.js`** — not read on every request. **ADMIN_PASSWORD** cannot be `admin123`, `ChangeMe123!`, or `propz@2026` in production if set. |

### What the server **refuses** (process exits)

Defined in `server/config/env.js` — `assertSecureEnvironment()`:

1. Missing or short `JWT_SECRET`, or JWT in the **blocked list** above.
2. `NODE_ENV=production` and `ALLOW_DEV_OTP=true`.
3. `NODE_ENV=production` and `BYPASS_OTP=true`.
4. `NODE_ENV=production` and `ADMIN_RESET_PASSWORD=true`.
5. `NODE_ENV=production` and `ADMIN_PASSWORD` is one of the insecure defaults (if set).
6. `NODE_ENV=production` and **`CORS_ORIGIN` missing** (empty list after parse).

---

## 6. Copy-paste production `.env` template (fill secrets)

```env
NODE_ENV=production
PORT=5000

# MongoDB Atlas (example) — or mongodb://127.0.0.1:27017/propz if Mongo runs on same VPS
MONGO_URI=mongodb+srv://USER:PASSWORD@cluster.xxxxx.mongodb.net/propz?retryWrites=true&w=majority

# openssl rand -base64 48   OR   long random string, 32+ chars, NOT a placeholder
JWT_SECRET=PASTE_A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARACTERS

# Browser origins that may call the API (your React site)
CORS_ORIGIN=https://propzrealty.com,https://www.propzrealty.com

TRUST_PROXY=1

ALLOW_DEV_OTP=false
BYPASS_OTP=false
ADMIN_RESET_PASSWORD=false

FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nPASTE_LINES_HERE\n-----END PRIVATE KEY-----\n"
```

After editing: restart Node (PM2: `pm2 restart propz-api`).

---

## 7. MongoDB Atlas (typical production)

1. Create cluster → Database Access → user/password.
2. Network Access → **Add IP Address** → `0.0.0.0/0` (simplest) or your VPS IP only.
3. Copy **connection string** → set `MONGO_URI` (replace `<password>`).

---

## 8. Admin user

- URL: **`https://propzrealty.com/admin/login`**
- Create admin with: `cd server && node scripts/seedAdmin.js` (needs `ADMIN_*` in `.env`).
- Customers use **phone OTP** on `/login`; **admin** uses **email + password** (`/api/auth/login` allows admin in production).

---

## 9. Why projects might be empty

1. **API URL in build** — `VITE_API_URL` must be `https://api.propzrealty.com` before `npm run build`.
2. **CORS** — `CORS_ORIGIN` must include the exact site origin.
3. **Mongo empty** — run seeds or add projects in admin.
4. **Catalog filter** — public API only returns **approved** + **published** projects (see `server/controllers/projectController.js`).

---

## 10. Verification commands

```bash
curl -sS https://api.propzrealty.com/api/health
curl -sS https://api.propzrealty.com/api/status
curl -sS "https://api.propzrealty.com/api/projects?page=1&limit=3"
```

In browser: **propzrealty.com** → F12 → **Network** → reload → API calls should go to **`api.propzrealty.com`**.

---

## 11. Importing env in Hostinger “Environment Variables” UI

- Paste **key** and **value** **without** quotes around the whole line (some panels add quotes — avoid duplicate quotes for `FIREBASE_PRIVATE_KEY`).
- **Multi-line private key:** often paste as one line with `\n` as in the template above, or use the host’s “multiline” field if available.
- After saving, **restart** the Node application.

---

## 12. Local development (your machine)

- `NODE_ENV` unset or `development`
- `CORS_ORIGIN` can be omitted (defaults include `http://localhost:8080` etc.)
- `client`: leave `VITE_API_URL` unset; Vite proxies `/api` to `http://127.0.0.1:5000` (`vite.config.ts`)

---

For a shorter deploy checklist, see **`DEPLOY.md`**.
