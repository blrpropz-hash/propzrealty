# Report B — Dependency Vulnerability Report

**Runtime observed:** Node `v25.8.0`, npm `11.11.0`  
**App stack:** Express `5.2.1`, Mongoose `9.3.0`  
**Command used (read-only):** `npm audit --omit=dev`, `npm outdated`  
**No installs / no fixes applied.**

---

## Summary counts (`server/`)

| Severity | Vulnerable package nodes |
|----------|-------------------------:|
| Critical | 2 |
| High | 7 |
| Moderate | 16 |
| Low | 2 |
| **Total** | **27** |

**Production dependency tree size:** ~366 prod packages (453 total including optional).

**Client (correlation only):** 17 vulnerable nodes (2 critical, 12 high, 3 moderate). Hostinger “~40” ≈ server 27 + client portion / advisory inflation.

---

## Severity breakdown (notable)

### Critical (2 package nodes)

| Package | Installed | Latest (npm) | Advisory (GHSA) | Safe / remediation path | Breaking? |
|---------|-----------|--------------|-----------------|-------------------------|-----------|
| `protobufjs` | 7.5.4 | (transitive) | GHSA-xq3m-2v4x-88gg (+ multiple related protobufjs GHSAs) | Bump via parent (`firebase-admin` / `google-gax` chain) to pull `protobufjs` ≥ patched (≥7.6.5 typically once parents update) | **No** if only transitive bump; **Yes** if forced via `firebase-admin` major |
| `websocket-driver` | 0.7.4 | (transitive) | GHSA-mp7j-qc5w-4988, GHSA-xv26-6w52-cph6 | Update parent that pulls it (often Firebase/Google realtime stack) | Usually **No** (patch) |

**Exploitability note:** Critical `protobufjs` RCE class issues typically require attacker-controlled protobuf schema/decoding paths. In this app, risk is **indirect** (Firebase Admin / Google client libs), not a public “upload .proto and RCE” endpoint. Still must be remediated for scanner compliance and defense-in-depth.

### High (7)

| Package | Installed | Latest | Key GHSA | Safe path | Breaking? |
|---------|-----------|--------|----------|-----------|-----------|
| `@grpc/grpc-js` | 1.14.3 | transitive | GHSA-5375-pq7m-f5r2, GHSA-99f4-grh7-6pcq | Via `firebase-admin` / google-gax update | Likely **No** |
| `brace-expansion` | 2.0.2 | transitive | GHSA-f886-m6hf-6m8v (+ DoS family) | Transitive patch | **No** |
| `fast-xml-builder` | 1.1.4 | transitive | GHSA-5wm8-gmm8-39j9 | Via AWS SDK XML stack | Likely **No** |
| `form-data` | 2.5.5 | transitive | GHSA-hmw2-7cc7-3qxx | Patch ≥2.5.6 | **No** |
| `multer` | **2.1.1** (direct) | **2.2.0** | GHSA-72gw-mp4g-v24j, GHSA-3p4h-7m6x-2hcm | Direct bump to **≥2.2.0** | **No** (minor) |
| `node-forge` | 1.3.3 | transitive | GHSA-2328-f5f3-gj25 (+ related) | Via firebase-admin chain | Likely **No**/parent major |
| `path-to-regexp` | 8.3.0 | transitive (Express 5) | GHSA-j3q9-mxjg-w52f, GHSA-27v5-c462-wpq7 | Express / path-to-regexp patch when available | Possibly **No**; watch Express release |

### Moderate (16) — highlights

| Package | Installed | Latest | Notes | Breaking? |
|---------|-----------|--------|-------|-----------|
| `@anthropic-ai/sdk` | 0.89.0 | 0.115.0 | GHSA-p7fg-763f-g4gf (filesystem perms in local memory tool) | **Yes** (major-ish SDK jump) |
| `firebase-admin` | 13.7.0 | 14.2.0 | Pulls many Google/protobuf fixes | **Yes** (13→14) |
| `googleapis` | 144.0.0 | 174.0.1 | uuid / googleapis-common chain | **Yes** (large major span) |
| `mongoose` | 9.3.0 | 9.9.1 | GHSA-664h-wqgq-64gw prototype pollution in update casting | **No** (same major 9.x) |
| `qs` | 6.15.0 | transitive | stringify DoS | **No** |
| `uuid` | 11.1.0 | transitive | GHSA-w5hq-g745-h8pq | Patch minor |
| `@aws-sdk/xml-builder` / `fast-xml-parser` | transitive | | XML builder injection family | Via `@aws-sdk/client-s3` bump |
| Google stack (`google-gax`, `gaxios`, `teeny-request`, `retry-request`, `@google-cloud/*`) | various | | Mostly uuid/retry transitive | Often needs **firebase-admin** / **googleapis** bump |

### Low (2)

| Package | Issue | Breaking? |
|---------|-------|-----------|
| `@tootallnate/once` | Incorrect control flow scoping | No |
| `body-parser` | DoS if invalid `limit` disables enforcement — **your limit is hardcoded `'10mb'`** so practical risk low | No |

---

## Direct dependencies inventory (`package.json`)

| Package Name | Installed Version | Latest Version | Vulnerability Severity | CVE / Advisory | Safe Version (guidance) | Breaking Change |
|--------------|-------------------|----------------|------------------------|----------------|-------------------------|-----------------|
| `@anthropic-ai/sdk` | 0.89.0 | 0.115.0 | Moderate | GHSA-p7fg-763f-g4gf | ≥0.92 / prefer 0.115.x after testing | **Yes** |
| `@aws-sdk/client-s3` | 3.1029.0 | 3.1105.0 | Moderate (transitive XML) | via fast-xml-* | Latest 3.x after smoke | **No** |
| `bcryptjs` | 3.0.3 | 3.0.3 | None reported | — | Current | No |
| `cookie-parser` | 1.4.7 | 1.4.7 | None reported | — | Current | No |
| `cors` | 2.8.6 | 2.8.6 | None reported | — | Current | No |
| `dotenv` | 17.3.1 | 17.4.2 | None reported | — | 17.4.2 | No |
| `express` | 5.2.1 | 5.2.1 | High (transitive `path-to-regexp`) | GHSA-j3q9-mxjg-w52f | Wait for Express patch / monitor | Possibly |
| `express-rate-limit` | 7.5.1 | 8.6.2 | None on 7.5.1 | — | Optional major 8.x | **Yes** (v8) |
| `firebase-admin` | 13.7.0 | 14.2.0 | Moderate (tree) | pulls critical protobufjs | Plan **14.x** in staging | **Yes** |
| `googleapis` | 144.0.0 | 174.0.1 | Moderate (tree) | uuid chain | Staged major bump | **Yes** |
| `helmet` | 8.1.0 | 8.3.0 | None reported | — | 8.3.0 | No |
| `jsonwebtoken` | 9.0.3 | 9.0.3 | None reported | — | Current | No |
| `mammoth` | 1.12.0 | 1.12.0 | None reported | — | Current | No |
| `mongoose` | 9.3.0 | 9.9.1 | Moderate | GHSA-664h-wqgq-64gw | **≥9.7.2 / 9.9.1** | **No** |
| `multer` | 2.1.1 | 2.2.0 | High | GHSA-72gw-mp4g-v24j, GHSA-3p4h-7m6x-2hcm | **≥2.2.0** | **No** |
| `pdf-parse` | 2.4.5 | 2.4.5 | None reported | — | Current | No |
| `speakeasy` | 2.0.0 | 2.0.0 | None reported | — | Maintained enough for TOTP; consider `otplib` long-term | N/A |
| `tesseract.js` | 7.0.0 | 7.0.0 | None reported | — | Heavy WASM; monitor | N/A |

---

## `npm outdated` (direct, read-only)

| Package | Current | Wanted | Latest |
|---------|---------|--------|--------|
| `@anthropic-ai/sdk` | 0.89.0 | 0.89.0 | 0.115.0 |
| `@aws-sdk/client-s3` | 3.1029.0 | 3.1105.0 | 3.1105.0 |
| `dotenv` | 17.3.1 | 17.4.2 | 17.4.2 |
| `express-rate-limit` | 7.5.1 | 7.5.1 | 8.6.2 |
| `firebase-admin` | 13.7.0 | 13.10.0 | 14.2.0 |
| `googleapis` | 144.0.0 | 144.0.0 | 174.0.1 |
| `helmet` | 8.1.0 | 8.3.0 | 8.3.0 |
| `mongoose` | 9.3.0 | 9.9.1 | 9.9.1 |
| `multer` | 2.1.1 | 2.2.0 | 2.2.0 |

---

## Malware / abandoned package review

| Package | Status |
|---------|--------|
| All direct deps | Mainstream, reputable publishers |
| `speakeasy` | Mature but largely unmaintained; **not malware**; TOTP still widely used |
| `tesseract.js` | Legitimate OCR; large attack surface if fed untrusted PDFs/images on admin paths |
| No typosquat / known malware packages detected in direct deps |

---

## Interpretation for Hostinger

Scanners flag **volume of advisories**, especially transitive Critical on `protobufjs` and High on `multer`/`path-to-regexp`/`node-forge`. This is **dependency debt**, not proof of active compromise.
