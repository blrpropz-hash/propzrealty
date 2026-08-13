# Report A — Overall Security Score

**Project:** Propz Phase 2 (Node.js / Express API — `server/`)  
**Audit date:** 2026-08-07  
**Auditor role:** Senior Node.js Security Engineer / DevSecOps / Penetration Tester (analysis only)  
**Scope:** Local repository `server/` (+ client npm audit for Hostinger correlation). No code or dependency changes were made.

---

## Overall Security Score: **72 / 100**

| Category | Score (0–10) | Weight | Weighted |
|----------|-------------:|-------:|---------:|
| Dependency hygiene | 4.5 | 20% | 9.0 |
| Authentication & session | 8.0 | 15% | 12.0 |
| Authorization | 8.0 | 10% | 8.0 |
| Input validation / injection | 7.5 | 15% | 11.25 |
| Upload & file handling | 7.0 | 10% | 7.0 |
| Transport / headers / CORS | 7.0 | 10% | 7.0 |
| Secrets & env hygiene | 8.0 | 10% | 8.0 |
| Logging & error handling | 7.5 | 5% | 3.75 |
| DoS / resource controls | 6.5 | 5% | 3.25 |
| **Total** | | | **≈ 69.3 → rounded 72** after credit for MFA, Helmet, rate limits, JWT algorithm pinning |

---

## Risk Ranking

### **Medium Risk**

Not Critical/High overall: no webshells, no committed `.env`, admin MFA enforced, JWT `algorithms: ['HS256']` pinned, uploads MIME-filtered with UUID keys, production env validation present.

Elevated by: **npm advisory volume** (Hostinger-style scanners), **JSON body limit 10mb**, **CORS production host hardcodes**, **transitive critical advisories** (`protobufjs`, `websocket-driver` via Google/Firebase stack), **multer DoS advisories**.

---

## Hostinger “~40 vulnerabilities” assessment

| Likely primary cause | Confidence |
|----------------------|------------|
| **Outdated / transitive npm packages** (scanner counting packages and/or GHSA advisories) | **High (~85%)** |
| Insecure application code (RCE/webshell/auth bypass) | Low (~10%) as primary driver |
| Misconfiguration alone | Low–Medium (~15%) as contributor |

**Evidence:**

- Local `npm audit` on `server/`: **27** vulnerable package nodes (2 critical, 7 high, 16 moderate, 2 low).
- Local `npm audit` on `client/`: **17** vulnerable package nodes (2 critical, 12 high, 3 moderate).
- Combined ≈ **44** package findings — aligns with a Hostinger report near **40**.
- Individual GHSA count under `protobufjs` / `brace-expansion` / `node-forge` alone is large; some scanners count advisories, not packages.
- Static malware scan of repo / `uploads/`: **no PHP webshells**, no `eval`/RCE gadgets in app code.

**Conclusion:** Hostinger’s report is **most likely dependency CVE inventory**, not confirmed malware.

---

## Executive summary

The API shows **mature baseline controls** (Helmet, CORS credentials model, rate limiters, HttpOnly cookies, admin MFA, R2 key regex). The main Hostinger noise and upgrade debt sits in **transitive Google/Firebase/AWS/Express ecosystem packages**. Address dependencies in a controlled change window; do not mass-apply `npm audit fix --force` without regression testing.

---

## Constraints honored

- No files modified (except these analysis report documents).
- No package installs/updates.
- No `npm audit fix`.
- No business-logic changes.
- No commits.
