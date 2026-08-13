# Report D — Safe Upgrade Plan

**Important:** This is a **manual plan only**. Do **not** run `npm audit fix`, `npm audit fix --force`, or unattended major upgrades in production without staging.

---

## Priority legend

| Priority | Meaning |
|----------|---------|
| P0 | Do first — scanner Critical / directly reachable High |
| P1 | Next window — High / Moderate with clear patches |
| P2 | Planned — majors / low exploitability |
| P3 | Optional hygiene |

---

## Safe upgrade table

| Package | Current Version | Safe Version (target) | Breaking Change Risk | Estimated Fix Time | Priority |
|---------|-----------------|----------------------|----------------------|--------------------|----------|
| `multer` | 2.1.1 | **2.2.0** (or latest 2.x) | **Low** (minor) | 30–60 min + upload smoke | **P0** |
| `mongoose` | 9.3.0 | **9.9.1** (or ≥ patched 9.7.2+) | **Low** (same major) | 1–2 h (CRUD regression) | **P0** |
| `helmet` | 8.1.0 | **8.3.0** | **Low** | 15 min | **P1** |
| `dotenv` | 17.3.1 | **17.4.2** | **Low** | 10 min | **P3** |
| `@aws-sdk/client-s3` | 3.1029.0 | **3.1105.0** (latest 3.x) | **Low–Med** | 1 h (R2 upload/download) | **P1** |
| `firebase-admin` | 13.7.0 | First try **13.10.0** (wanted); then stage **14.2.0** | **Med** for 13.10; **High** for 14.x | 2–4 h OTP/MFA/Firebase | **P0** (for protobufjs tree) |
| `googleapis` | 144.0.0 | Staged toward **174.x** or intermediate | **High** | 2–3 h Sheets flows | **P1** |
| `@anthropic-ai/sdk` | 0.89.0 | **0.115.0** after changelog review | **High** | 2 h brochure/import AI | **P2** |
| `express-rate-limit` | 7.5.1 | Stay on 7.x unless needed; **8.x** optional | **Med–High** (v8 API) | 1–2 h | **P3** |
| `express` | 5.2.1 | Stay; monitor `path-to-regexp` fix | — | — | **P1** (watch) |
| Transitive `protobufjs` | 7.5.4 | ≥ patched via parents | Via firebase-admin | Included above | **P0** |
| Transitive `websocket-driver` | 0.7.4 | Patched via parents | Via firebase stack | Included above | **P0** |
| Transitive `node-forge` / `@grpc/grpc-js` / `brace-expansion` / `form-data` / `qs` / `uuid` | various | Prefer parent bumps over manual overrides | Varies | Bundle with firebase/googleapis | **P1** |
| `speakeasy` | 2.0.0 | Keep for now | N/A | — | **P3** (evaluate `otplib` later) |
| `tesseract.js` | 7.0.0 | Keep | N/A | — | **P3** |

---

## Recommended rollout sequence (manual)

### Wave 1 — Low risk, high scanner impact (½ day)

1. Create a git branch (when you choose to implement — **not done in this audit**).
2. Manually set in `package.json` (example intent only):
   - `multer` → `^2.2.0`
   - `mongoose` → `^9.9.1`
   - `helmet` → `^8.3.0`
3. On a **staging** machine only: `npm install` → run smoke (`npm run smoke`) → admin upload + project CRUD.
4. Re-run **`npm audit`** (report only) and compare counts.

### Wave 2 — Firebase / Google tree (1–2 days)

1. Bump `firebase-admin` within v13 first (`13.10.0`), retest OTP + admin MFA.
2. If Critical `protobufjs` remains, plan `firebase-admin@14` in staging.
3. Separately bump `googleapis` with Google Sheets integration tests (site visits, WhyPropz, users, projects tabs).

### Wave 3 — AWS + Anthropic (½–1 day)

1. `@aws-sdk/client-s3` latest 3.x — verify R2 put/get/stream.
2. `@anthropic-ai/sdk` only after reading changelog (breaking SDK surfaces).

### Wave 4 — Config hardening (code changes — describe only)

| Change | Why |
|--------|-----|
| Reduce `express.json` limit; raise only on import routes | DoS |
| Production CORS: remove hardcoded localhost/legacy hosts | Origin abuse |
| SSRF allowlist for Google Doc fetch | Admin SSRF |
| Rotate any credentials that ever left the machine | Ops |
| Delete local `server/scripts/output/developer-credentials-*.json` after rotating those passwords | Secret sprawl |

**Do not** use `npm audit fix --force` — it may jump majors (`firebase-admin` 14, `googleapis` 174, Anthropic 0.115) without staged testing.

---

## Overrides policy

Avoid `overrides` / `resolutions` unless:

- Parent packages cannot bump within 30 days, **and**
- You verify the overridden module’s peer compatibility, **and**
- You document the override for removal after parent upgrade.

---

## Acceptance criteria after upgrades

- [ ] `npm audit` Critical = 0 (or documented accepted risk)
- [ ] OTP login works
- [ ] Admin MFA login works
- [ ] R2 upload + `/uploads/:key` stream works
- [ ] Google Sheets append still works
- [ ] Brochure / CMS import still works
- [ ] No new 5xx on public project listing

---

## Hostinger response guidance (ops)

When replying to Hostinger / marking alert resolved:

1. State findings are **npm advisory inventory**, not malware.
2. Attach this audit folder evidence.
3. Commit to a **staged dependency remediation window** (Wave 1–2).
4. Confirm live `public_html` has **no unexpected `.php`** files (separate from Node API).
5. Confirm FTP/hPanel passwords rotated if the alert mentioned compromised files on shared hosting.

---

## Final risk statement

| Item | Assessment |
|------|------------|
| Project risk tier | **Medium Risk** |
| Hostinger ~40 vulns primarily from | **Outdated / transitive npm packages** |
| Confidence | **~85%** |
| Secondary contributors | Config (JSON size, CORS hardcodes), no AV on uploads |
| Evidence of active malware in repo | **None found** |
