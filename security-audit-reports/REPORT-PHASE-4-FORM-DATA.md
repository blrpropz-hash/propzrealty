# Phase 4 Report — One High Fix (`form-data`)

**Date:** 2026-08-07  
**Scope:** Eliminate **one** High vulnerability only, then stop.  
**Prior phases preserved:** firebase-admin 13.10.0, protobufjs/websocket-driver overrides, multer 2.2.0, mongoose 9.9.1.

---

## STEP 1 — Remaining High vulnerabilities (before this fix)

Audit before: **Critical 0 / High 5 / Moderate 14 / Low 2**

| Package | Current | Fixed version (registry) | Direct/Transitive | Severity | GHSA | Parent chain | Breaking risk |
|---------|---------|--------------------------|-------------------|----------|------|--------------|---------------|
| `form-data` | 2.5.5 | **2.5.6** | Transitive | High | [GHSA-hmw2-7cc7-3qxx](https://github.com/advisories/GHSA-hmw2-7cc7-3qxx) | `firebase-admin` → `@google-cloud/storage` → `retry-request` → `@types/request` | **Very low** (patch 2.5.5→2.5.6) |
| `@grpc/grpc-js` | 1.14.3 | **1.14.4** | Transitive | High | GHSA-5375-pq7m-f5r2, GHSA-99f4-grh7-6pcq | `firebase-admin` → firestore → `google-gax` | Low (patch) |
| `brace-expansion` | 2.0.2 | **2.1.4** (≥) | Transitive | High | GHSA-f886-m6hf-6m8v (+family) | firebase → gaxios → rimraf → glob → minimatch | Low–Med |
| `fast-xml-builder` | 1.1.4 | **≥1.1.7** | Transitive | High | GHSA-5wm8-gmm8-39j9 | firebase storage → `fast-xml-parser` | Low |
| `path-to-regexp` | 8.3.0 | **8.4.2** | Transitive | High | GHSA-j3q9-mxjg-w52f, GHSA-27v5-c462-wpq7 | `express` → `router` | Low–Med (routing) |

`node-forge` is **not** in the current High set after Phase 1.

---

## STEP 2 — Safest-first order

1. **`form-data@2.5.6`** — patch-only within 2.5.x  
2. `@grpc/grpc-js@1.14.4` — patch-only within 1.14.x  
3. `fast-xml-builder@≥1.1.7` — same major 1.x  
4. `brace-expansion@2.1.4` — same major 2.x  
5. `path-to-regexp@8.4.2` — express/router surface (more sensitive)

---

## STEP 3 — Fix strategy decision (all High)

| Package | Strategy | Why |
|---------|----------|-----|
| **form-data** | **C — temporary override** | Not a direct dep. Parent is `@types/request` (types package); cannot sensibly “upgrade the parent” to clear runtime form-data. Direct add would be unrelated. Override to **2.5.6** is the least-break fix. |
| `@grpc/grpc-js` | C (later) or B via google-gax/firebase | Not done this phase |
| `brace-expansion` | C later | Nested deep under firebase |
| `fast-xml-builder` | C or B via storage XML stack | Later |
| `path-to-regexp` | C or A via Express when ready | User said don’t touch Express unless confirmed — it *is* the parent, but higher routing risk; deferred |

---

## STEP 4 — Implemented (ONE fix only)

Added to existing `overrides` (Phase 1 pins kept):

```json
"form-data": "2.5.6"
```

```bash
npm install --no-fund --no-audit
```

---

## STEP 5 — Verification

| Check | Result |
|-------|--------|
| Firebase Admin init | OK |
| Multer 2.2.0 | Intact |
| Mongoose 9.9.1 | Intact |
| Server start + MongoDB | OK |
| `GET /api/health` | OK |
| Upload route gate | `POST /api/admin/upload` → **401** (expected) |
| Peer conflicts | None (`form-data@2.5.6 overridden`) |
| App code / API / schema | **Unchanged** |

---

## STEP 6 — Audit before / after

| Severity | Before | After |
|----------|-------:|------:|
| Critical | 0 | **0** |
| **High** | **5** | **4** (−1) |
| Moderate | 14 | **14** |
| Low | 2 | **2** |
| Total | 21 | **20** |

`form-data` cleared from audit. Remaining High: `@grpc/grpc-js`, `brace-expansion`, `fast-xml-builder`, `path-to-regexp`.

---

## STEP 7 — Stop (High decreased)

### Summary

| Item | Value |
|------|--------|
| Package updated | `form-data` (override) |
| Old version | **2.5.5** |
| New version | **2.5.6** |
| Why chosen | Safest High: patch-only, `fixAvailable: true`, no app code, no Express/Firebase major bump |
| Files changed | `server/package.json`, `server/package-lock.json` |
| Backup | `security-phase-4-form-data-backup/` |

### Git diff summary
```diff
 "overrides": {
   "protobufjs": "7.6.5",
-  "websocket-driver": "0.7.5"
+  "websocket-driver": "0.7.5",
+  "form-data": "2.5.6"
 }
```

### Rollback
```bash
cd server
cp ../security-phase-4-form-data-backup/package.json ./package.json
cp ../security-phase-4-form-data-backup/package-lock.json ./package-lock.json
npm ci
```

### Recommended next High (when requested)
**`@grpc/grpc-js` → 1.14.4** via override (next safest patch).
