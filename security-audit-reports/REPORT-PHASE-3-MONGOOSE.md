# Phase 3 Report — Mongoose Upgrade Only

**Date:** 2026-08-07  
**Branch:** `security-phase-1`  
**Scope:** `mongoose` **only**. Phase 1/2 packages and overrides untouched.

---

## STEP 1 — Version & advisory research

| Item | Value |
|------|--------|
| Installed (before) | **9.3.0** (`^9.3.0`) |
| Latest stable **same major (9.x)** | **9.9.1** (npm registry) |
| Latest overall | **9.9.1** |
| Chosen target | **9.9.1** |
| Security advisory | [GHSA-664h-wqgq-64gw](https://github.com/advisories/GHSA-664h-wqgq-64gw) — prototype pollution in update casting via `__proto__`-prefixed dotted paths |
| Vulnerable range (npm audit) | `9.0.0 – 9.7.1` |
| Patched from | **≥ 9.7.2** (fix notes in 9.7.2 changelog: schema path lookup / special properties) |
| Official changelog | [Automattic/mongoose CHANGELOG.md](https://raw.githubusercontent.com/Automattic/mongoose/master/CHANGELOG.md) — 9.3→9.9 is fixes/perf/types/features within major 9; **no major migration required** |
| Migration guide | N/A for same-major 9.x → 9.x (major migrations apply to 7→8 / 8→9) |

**Reason for update:** Clear Moderate mongoose advisory while staying on major 9 with least break risk.

---

## STEP 2 — Compatibility report (pre-change)

### Connection
- `config/db.js`: `mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })`
- **No** deprecated `useNewUrlParser` / `useUnifiedTopology` / `useCreateIndex` / `useFindAndModify`

### Patterns in use
| Pattern | Present? | Risk for 9.3→9.9 |
|---------|----------|------------------|
| Schemas / Models | Yes (`models/*`) | Low |
| `find` / `findOne` / `findById` | Yes | Low |
| `updateOne` / `updateMany` | Yes | Low (advisory targets unsafe path casting — fixed upstream) |
| `lean()` | Yes | Low |
| `aggregate()` | Yes (activity/visitor/callTrack) | Low |
| `populate()` | Limited / not central | Low |
| Transactions / sessions | **Not found** | N/A |
| `bulkWrite()` | **Not found** | N/A |
| `$where` | **Not found** | N/A |
| Plugins / heavy custom middleware | Standard model hooks (bcrypt) | Low |

### Pre-existing note (not a blocker)
- Startup may log duplicate index warning on `BlogPost.slug` (index declared twice). Present before this upgrade; **not** required to change for compatibility. Per rules: models not modified.

**Conclusion:** Same-major upgrade to **9.9.1** is **safe without application code changes**.

---

## STEP 3 — Upgrade performed

```bash
npm install mongoose@9.9.1 --save --no-fund --no-audit
```

- Did **not** run `npm audit fix` / `--force`
- Did **not** change any other direct dependency
- Transitive lock updates under mongoose’s own tree (e.g. driver) are expected from npm when upgrading mongoose only

---

## STEP 4–5 — Compatibility & verification

| Check | Result |
|-------|--------|
| `mongoose.version` | **9.9.1** |
| MongoDB connect | OK |
| `find` / `findOne` / `findById` / `lean` | OK |
| `aggregate` | OK |
| `ObjectId` | OK |
| Models load (Project, User, Lead, Developer, CmsPage) | OK |
| Peer conflicts (`npm ls mongoose`) | Clean |
| Phase 1 overrides | Intact (`protobufjs` 7.6.5, `websocket-driver` 0.7.5) |
| Phase 2 multer | Intact (**2.2.0**) |
| firebase-admin | Intact (**13.10.0**) |
| App code / schemas / API responses | **Unchanged** |
| Breaking change requiring code edits | **None detected** → proceeded |

---

## STEP 6 — Smoke tests

| Test | Result |
|------|--------|
| Server start | OK |
| `GET /api/health` | OK |
| `GET /api/projects?limit=2` (list/pagination) | **200** with `data/page/limit/totalItems` |
| `GET /api/auth/me` (auth gate) | **401** `TOKEN_MISSING` (expected) |
| Project/User/Lead counts | OK (live DB) |
| Developer / CMS model queries | OK |
| Full browser Admin/User login UI | Not automated (needs credentials); JWT middleware + DB auth models load |

---

## STEP 7 — Audit before / after

| Severity | Before | After |
|----------|-------:|------:|
| Critical | 0 | **0** |
| High | 5 | **5** |
| **Moderate** | **15** | **14** (−1 mongoose cleared) |
| Low | 2 | **2** |
| Total | 22 | **21** |

`mongoose` no longer listed in `npm audit`.

---

## STEP 8 — Summary

| Item | Value |
|------|--------|
| Old version | **9.3.0** |
| New version | **9.9.1** |
| Reason | Patch GHSA-664h-wqgq-64gw; stay on major 9 |
| Breaking changes | **None requiring code changes** |
| Files modified | `server/package.json`, `server/package-lock.json` |
| Backup | `security-phase-3-mongoose-backup/` |
| Git diff | `mongoose ^9.3.0 → ^9.9.1` + lockfile |

```
 server/package-lock.json | 57 +++++++++++++++++++++++++++---------------------
 server/package.json      |  2 +-
 2 files changed, 33 insertions(+), 26 deletions(-)
```

### Rollback steps
```bash
cd server
cp ../security-phase-3-mongoose-backup/package.json ./package.json
cp ../security-phase-3-mongoose-backup/package-lock.json ./package-lock.json
npm ci
# or: npm install mongoose@9.3.0 --save --no-fund --no-audit
```

### Stopped after Mongoose only
No googleapis / AWS / Anthropic / Helmet / Express / Firebase / Multer / overrides changes.
