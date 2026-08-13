# Report C — Code Security Findings

**Scope:** `server/` source (routes, controllers, middleware, models, config).  
**Method:** Static review + pattern search. No dynamic pentest against production.  
**No code was modified.**

---

## C1. Findings table

| File | Issue | Severity | Description | Recommendation (do not auto-apply) |
|------|-------|----------|-------------|--------------------------------------|
| Transitive: `protobufjs` via Firebase/Google | Critical advisory class (RCE/DoS) | **Critical** (dependency) | Scanner-critical; exploit path is library-level, not a custom endpoint | Upgrade `firebase-admin` (and related) in staging; re-run `npm audit` |
| Transitive: `websocket-driver` | Resource limit / protocol abuse | **Critical** (dependency) | Same | Parent-package update |
| `package.json` → `multer@2.1.1` | Nested field / aborted upload DoS | **High** | Public multipart endpoints behind auth still DoS-able for process | Plan bump to `multer@≥2.2.0` + load test admin uploads |
| `server.js` (`express.json({ limit: '10mb' })`) | Large JSON DoS | **Medium** | 10mb JSON on all routes increases memory pressure | Lower global limit (e.g. 100–256kb); raise only on specific import routes |
| `server.js` CORS `isAllowedOrigin` | Hardcoded hosts incl. localhost / legacy domains in production path | **Medium** | Production allows `localhost`, `blrprop.in`, apex variants even when `CORS_ORIGIN` set | Rely solely on `CORS_ORIGIN` in production; remove hardcodes |
| `lib/cms/import/projectImportPipeline.js` `fetchDocHtml` | SSRF (admin-authenticated) | **Medium** | Admin can pass arbitrary `googleDocUrl` / URL → server-side fetch | Allowlist `docs.google.com` only; block private IP ranges / link-local |
| `mongoose` 9.3.0 | Prototype pollution in update casting | **Medium** (dep) | Risk if untrusted keys reach `$set` paths | Upgrade mongoose ≥ patched 9.7.2+; keep field allowlists on updates |
| Models (`User`/`Admin`/`Developer`) bcrypt cost **10** | Password hashing strength | **Low** | 10 rounds acceptable; OWASP often suggests ≥12 for new systems | Consider 12 on next auth hardening pass |
| Auth JWT `expiresIn: '7d'` | Long-lived access token | **Low–Medium** | No refresh-token rotation; cookie maxAge 7d | Shorter access TTL + refresh, or idle timeout |
| Upload pipeline | No antivirus / content disarm | **Low–Medium** | MIME + extension map + UUID names; no AV | Optional ClamAV/R2 scanning for admin uploads |
| `crossOriginResourcePolicy: false` (Helmet) | CORP disabled | **Low** | Needed for cross-origin media; slightly weaker isolation | Keep if required; document threat model |
| Public `GET /uploads/:objectKey` | Unauthenticated object fetch | **Low** (by design) | Keys are UUID-hard; enumeration impractical | Keep key regex; consider signed URLs long-term |
| `POST /api/auth/activity/public` | Unauthenticated activity ingest | **Low** | Rate-limited; spam/analytics pollution | Keep limits; validate payload strictly |
| `POST /api/track-call`, `/api/track-visit` | Public tracking | **Low** | Rate-limited; visit identity from JWT only (good) | Maintain; monitor abuse |
| `POST /api/meta/events` | Public Meta CAPI relay | **Low–Medium** | Whitelist + limiter (per prior review) | Ensure event allowlist stays tight |
| CMS `customHtml` / admin HTML | Stored XSS to site visitors | **Medium** (trust model) | Admin-authored HTML rendered on frontend | Sanitize HTML or restrict to trusted admins only |
| No CSRF token middleware | Cookie session CSRF | **Low–Medium** | `SameSite=Lax` mitigates many cases; state-changing cookie auth still CSRF-adjacent for cross-site POST from allowed contexts | Prefer SameSite=strict for admin cookie or CSRF tokens for admin |
| No `compression` middleware | N/A security | Info | Not a vuln; performance only | Optional |
| Logging | Generally avoids password dumps | **Low** residual | `errorHandler` logs full err objects on 500 | Redact Authorization / cookie headers if ever logged |
| `scripts/output/developer-credentials-*.json` | Credentials on disk | **High** (ops) | Local password dump file (not in deploy zip after cleanup) | Delete/rotate; never upload; keep out of backups |
| Frontend Firebase fallback (client) | Misconfig risk | **Medium** | Prod build can fall back to bundled Firebase | Ensure `VITE_FIREBASE_*` set at build |

---

## C2. Checklist results (Steps 3–13)

### Injection

| Class | Result |
|-------|--------|
| SQL Injection | N/A (MongoDB) |
| NoSQL Injection | **Mostly mitigated** — search uses `escapeRegex`; avoid passing raw `req.query` objects into filters. Watch mass-assignment on admin updates. |
| Command Injection | **Not found** — no `child_process` in app runtime code |
| Prototype Pollution | **Dependency risk** (mongoose); avoid `__proto__` keys in body→update |
| Path Traversal | **Mitigated** on `/uploads/:objectKey` via `UPLOAD_OBJECT_KEY_REGEX` |
| RCE | **No app-level RCE**; dependency critical advisories only |
| SSRF | **Present on admin import URL fetch** (see finding) |
| XSS | API returns JSON; stored HTML from CMS is frontend concern |
| CSRF | Partially mitigated by SameSite=Lax |
| Open Redirect | No clear open redirect in reviewed auth flows |

### Authentication (Step 7)

| Control | Status |
|---------|--------|
| JWT verify with `algorithms: ['HS256']` | **Good** |
| `JWT_SECRET` min 32 + block reject | **Good** (`assertSecureEnvironment`) |
| Access token TTL | 7d (user/dev); MFA pending 10m |
| Refresh tokens | **Not implemented** |
| Cookie `httpOnly` | **Yes** |
| Cookie `secure` | **Yes in production** |
| Cookie `sameSite` | **`lax`** |
| bcrypt | **Yes** (bcryptjs, rounds 10) |
| Admin MFA (`mfaVerified`) | **Enforced** for `isAdmin` |
| Password auth hardening | Generic login errors; length cap 256 |

### Middleware / Express (Step 5)

| Control | Status |
|---------|--------|
| Helmet | **Configured** (CSP + others); CORP disabled intentionally |
| CORS | Configured; production hardcodes widen allowlist |
| Rate limiting | **Present** on auth/OTP/leads/admin/visits/etc. |
| Compression | **Not used** |
| Body parser limits | JSON **10mb**, urlencoded **1mb** |
| Request validation | Partial (controllers + helpers); not a global schema layer |
| Error handling | Central `errorHandler`; hides 500 detail in production |

### MongoDB (Step 6)

| Check | Status |
|-------|--------|
| `$where` | **Not found** |
| Regex | Escaped in project search |
| Dynamic queries from full `req.body` | Some admin update paths — prefer allowlists |
| Mass assignment | Possible on developer/project update if payload wide — review field allowlists |

### Uploads (Step 9)

| Check | Status |
|-------|--------|
| Allowed MIME map | **Yes** (`uploadMime.js`) |
| Extension derived from MIME | **Yes** (UUID filename) |
| Max size | 8–100MB depending on route |
| Filename sanitization | **Good** (server-generated names) |
| Virus scan | **None** |
| Directory traversal | **Blocked** by key regex |

### Environment (Step 8)

| Check | Status |
|-------|--------|
| `.env` gitignored | **Yes** |
| Secrets committed | **No** tracked `.env` |
| Production validation | Mongo, CORS, Firebase, R2 required |
| Debug OTP bypass blocked in prod | **Yes** |
| STATUS endpoint gated | **Yes** (`x-status-key`) |

### Production headers (Step 10)

| Control | API (`helmet`) | Frontend `.htaccess` |
|---------|----------------|----------------------|
| HSTS | Via Helmet defaults when HTTPS | Explicit |
| CSP | Custom API CSP | Explicit marketing CSP |
| X-Frame-Options / frame-ancestors | `frameAncestors: 'none'` | SAMEORIGIN |
| X-Content-Type-Options | Helmet | nosniff |
| Referrer-Policy | Helmet default/set | strict-origin-when-cross-origin |
| Permissions-Policy | — | Present on static site |

### Logging (Step 11)

| Check | Status |
|-------|--------|
| Passwords logged | **Not observed** in hot paths |
| JWT logged | **Not observed** |
| Cookies logged | **Not observed** |
| Full Error objects on 500 | Yes — ensure no secret leakage in err messages |

### Performance / DoS (Step 13)

| Risk | Notes |
|------|-------|
| Large JSON | 10mb global |
| Multer nested fields | Advisory high |
| `path-to-regexp` ReDoS | Express 5 route compiler |
| Unhandled rejections | Logged (good) |
| Event-loop blocking | OCR/PDF/AI on admin paths — keep behind auth + limits |

---

## C3. API endpoint inventory (Step 4)

Auth legend: **Public** / **User JWT** / **Admin JWT+MFA** / **Developer JWT** / **Optional JWT**.

| Endpoint | Method | Auth | Potential Risk | Severity | Recommendation |
|----------|--------|------|----------------|----------|----------------|
| `/api/health` | GET | Public | Info disclosure minimal | Low | Keep |
| `/api/health/firebase` | GET | Blocked in prod | Secret shape leakage if exposed | High if open | Keep `blockDetailedHealthInProduction` |
| `/api/health/sheets` | GET | Blocked in prod | Same | High if open | Same |
| `/api/status` | GET | Prod: `x-status-key` | Infra status | Low | Rotate STATUS_SECRET_KEY |
| `/uploads/:objectKey` | GET | Public | Object theft if key leaks | Low | Signed URLs optional |
| `/api/auth/register` | POST | Public + limiter | Account spam | Medium | Keep limiter; CAPTCHA if abused |
| `/api/auth/login` | POST | Public + limiter | Credential stuffing | Medium | Keep limiter/MFA for admin |
| `/api/auth/admin/mfa/*` | mixed | Admin | MFA bypass attempts | Medium | Limiters present |
| `/api/auth/logout` | POST | Cookie clear | Low | — | — |
| `/api/auth/me` | GET | User | Low | — | — |
| `/api/auth/shortlist` | GET/PUT | User | Low | — | — |
| `/api/auth/saved-searches` | GET/PUT | User | Low | — | — |
| `/api/auth/brochure-downloads` | POST | Optional | Lead spam | Low | Limiter |
| `/api/auth/activity` | POST | User | Low | — | — |
| `/api/auth/activity/public` | POST | Public | Analytics spam | Low | Limiter |
| `/api/auth/heartbeat` | POST | Optional | Low | — | Limiter |
| `/api/otp/request` | POST | Public | OTP flood / cost | Medium | Limiter present |
| `/api/otp/verify` | POST | Public | Brute force | Medium | Limiter |
| `/api/otp/verify-firebase` | POST | Public + reCAPTCHA | Auth bypass if Firebase misconfig | Medium | Keep Firebase rules strict |
| `/api/leads` | POST | Lead access + limiter | Abuse | Medium | — |
| `/api/public/leads` | POST | reCAPTCHA + consent | Spam | Medium | — |
| `/api/meta/events` | POST | Public + limiter | Open relay abuse | Medium | Strict event allowlist |
| `/api/projects`, `/api/project/:id` | GET | Public | Data scrape | Low | Cache/rate at edge if needed |
| `/api/seo-listings`, `/blogs`, `/hero-slides` | GET | Public | Low | — | — |
| `/api/settings`, `/api/pages/:key`, `/api/cms-pages/:slug` | GET | Public | Content scrape | Low | — |
| `/api/admin/*` (projects, users, uploads, CMS, settings, …) | * | **Admin+MFA** + adminLimiter | High impact if session stolen | High (impact) | Short admin TTL; CSRF harden |
| `/api/admin/upload`, `/media/upload`, brochure/import | POST | Admin | Malware upload / DoS | High | MIME ok; add AV; multer patch |
| `/api/site-visits` | POST/GET | User | Booking abuse | Medium | Limiter |
| `/api/track-call` | POST | Public | Spam | Low | Limiter |
| `/api/track-visit` | POST | Optional | Analytics spam | Low | IP limiter (204 on exceed) |
| `/api/extract-brochure` | POST | Developer | Resource burn | Medium | Size limit 20mb |
| `/api/advisor/project-chat` | POST | User | AI cost abuse | Medium | Limiter |
| `/api/developer/login` | POST | Public | Stuffing | Medium | Limiter |
| `/api/developer/projects`, `/upload` | * | Developer | Tenant isolation bugs | Medium | Verify `developerId` filters |
| `/api/expert-meetings` | POST | Optional + reCAPTCHA | Spam bookings | Medium | — |
| `/sitemap.xml`, `/llms.txt` | GET | Public | Low | — | — |
| `/og/projects/:slug` | GET | Public | Low | — | Escape HTML in OG templates |

---

## C4. Positive controls (credit)

- Production env fail-fast (`validateRequiredEnvironment`, `assertSecureEnvironment`)
- Admin MFA gate (`mfaVerified === true`)
- JWT algorithm allowlist
- HttpOnly auth cookie
- Upload MIME allowlist + unguessable object keys
- Rate limiters across sensitive routes
- Helmet enabled; `x-powered-by` disabled
- Visitor identity not trusted from body
- Regex escaping on public project search
- Error responses sanitized in production for 500s
