# Propz SSR Migration (Next.js App Router) - TODO

## Phase 1: SSR scaffold + crawlable skeleton
- [x] Create Next.js App Router app in `next/`
- [x] Configure `output: "standalone"` in `next.config.ts`
- [x] Add `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`
- [x] Add `src/app/sitemap.ts`, `src/app/robots.ts`
- [x] Port `/` to `next/src/app/(public)/page.tsx` with `generateMetadata()` (SSR)
- [x] Add SSR-safe projects fetch shim `next/src/server/api/projects.ts`

## Phase 2: Port core public routes (UI reuse, SSR-first)
- [ ] Port `/projects` (SSR data + SEO)
- [ ] Port `/projects/:area/:slug`
- [ ] Port `/projects/:id`
- [ ] Replace client-only SEO (`applySeo`, `applyJsonLd`) with Next `generateMetadata()` + server JSON-LD scripts

## Phase 3: Router/link replacements + hydration safety
- [ ] Replace `react-router-dom` imports with Next equivalents (`next/link`, route params)
- [ ] Guard `window`/`document` usage by moving into `
