# Real-estate developer website

Public website and private dashboard for a single residential developer.
Stack: Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4.
Supabase Auth, Postgres and Storage. See [docs/PLAN.md](docs/PLAN.md) and
[docs/ADMIN_SETUP.md](docs/ADMIN_SETUP.md).

## Current status: Phase 2 (auth, schema, access policies)

| Area | Status |
|---|---|
| Database schema, RLS, visit state machine (`supabase/migrations/`) | Written and tested against PGlite (see below). Not yet applied to a real Supabase project |
| Sign in, sign up, email verification, forgot and reset password, sign-out, developer login | Connected to Supabase Auth. Shows "not configured" until env vars are set |
| Access control: `/account/*` and booking need a verified customer; `/dashboard/*` needs `developer_admin` | Live (proxy, layouts, data functions, RLS) |
| Customer profile (`/account/profile`) | Live: reads and writes the customer's own `profiles` row |
| Developer account provisioning | `npm run admin:developer` (see ADMIN_SETUP.md) |
| Public site, project pages, filters | Still sample data (Phase 3) |
| My Visits, booking form, dashboard projects, visits and enquiries | Still sample data, clearly labelled. Phases 3 and 4 |
| Email notifications, uploads | Not started (Phases 3 and 5) |

Without Supabase configured, protected pages send visitors to sign-in, and sign-in reports that it isn't
configured. There is no demo login or bypass. To view the Phase 1 screens without signing in, check out the
`phase-1-prototype` tag.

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
npm test                  # unit + database tests
npm run test:db           # database tests only (migrations on PGlite)
npm run admin:developer -- <invite|grant|revoke> <email>   # trusted operator tool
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
src/lib/auth/         session, role checks, safe redirects, form schemas
src/lib/supabase/     server and admin clients (admin = server-only secret key)
src/proxy.ts          session refresh + optimistic sign-in redirect (not the security boundary)
src/demo/             sample data for not-yet-connected screens (guarded)
supabase/             config, migrations, email templates
tests/db/             RLS / RPC tests: migrations run on PGlite with a Supabase shim
src/config/site.ts    contact details, timezone, visiting hours (placeholders marked)
```

## Notes for this Next.js version

This project uses Next.js 16.5 with `cacheComponents` and `partialPrefetching`.
Read `node_modules/next/dist/docs/` before changing rendering code. In particular:

- `params`/`searchParams` must be awaited inside a `<Suspense>` child, or via `generateStaticParams`.
- Client hooks like `usePathname` need a `<Suspense>` boundary (see `src/components/ui/nav-link.tsx`).
- Don't read the clock (`Date.now()`) during server render; see `src/lib/data/clock.ts`.

## Database tests and their limits

`tests/db` runs every migration on [PGlite](https://pglite.dev) (Postgres in WebAssembly), on top of
`tests/db/supabase-shim.sql`. The shim recreates Supabase's roles, default grants, `auth.uid()` and the
`storage` schema. The tests act as anon, as customers A and B, and as a developer, through the same RLS and
grants the website uses.

The shim is an approximation. Before launch, the same scenarios must also be run against a real Supabase
stack (local Docker or a hosted dev project), which isn't available yet.
