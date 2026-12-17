# Real-estate developer website

Public website and private dashboard for a single residential developer.
Stack: Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4.
Planned: Supabase Auth, Postgres and Storage. See [docs/PLAN.md](docs/PLAN.md).

## Current status: Phase 1 (prototype)

Every screen exists as a layout prototype backed by **sample data** in `src/demo/`.
Nothing is saved or sent anywhere.

| Area | Status |
|---|---|
| Public site: home, project listing with filters, project detail, contact, policies | Prototype, sample data |
| Booking flow (`/projects/[slug]/visit`) | Prototype; no login required yet |
| Sign in, sign up, developer login, password reset, check email | Layout only; auth not connected |
| Customer account (`/account/*`) | Prototype, fixed sample customer, **not access controlled** |
| Developer dashboard (`/dashboard/*`) | Prototype, **not access controlled** |
| Visit workflow rules (`src/lib/visits/workflow.ts`) | Implemented and unit-tested (UI hints only; the database enforces from Phase 2) |
| Email, notifications, uploads | Not started (Phases 3–5) |

### The sample-data guard

`src/demo/guard.ts` throws unless `ALLOW_DEMO_DATA=true`. As a result:

- `npm run dev`, `npm run build:prototype` and `npm run start:prototype` set the flag and work.
- `npm run build` (a production build) **fails on purpose** until every page reads live data.
  Sample data can't reach production by accident.

## Scripts

```bash
npm install
npm run dev               # http://localhost:3000 (with sample data)
npm run lint
npm run typecheck
npm test                  # vitest unit tests
npm run build:prototype   # production build of the prototype
npm run check             # all of the above
```

## Layout

```
src/app/(public)/     public site + customer account (shares site header/footer)
src/app/(auth)/       sign-in / sign-up / reset screens
src/app/dashboard/    developer dashboard
src/components/       UI, site, visit and dashboard components
src/lib/data/         the ONLY modules pages read data from (swap point for Supabase)
src/lib/visits/       visit types + workflow transition rules
src/lib/projects/     project types + filter parsing
src/demo/             Phase 1 sample data (guarded)
src/config/site.ts    contact details, timezone, visiting hours (placeholders marked)
```

## Notes for this Next.js version

This project uses Next.js 16.5 with `cacheComponents` and `partialPrefetching`.
Read `node_modules/next/dist/docs/` before changing rendering code. In particular:

- `params`/`searchParams` must be awaited inside a `<Suspense>` child, or via `generateStaticParams`.
- Client hooks like `usePathname` need a `<Suspense>` boundary (see `src/components/ui/nav-link.tsx`).
- Don't read the clock (`Date.now()`) during server render; see `src/lib/data/clock.ts`.
