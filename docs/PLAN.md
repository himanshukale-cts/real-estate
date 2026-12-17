# Architecture and delivery plan

Approved 2026-12-17. This plan replaces the earlier Sanity-CMS / no-auth plan; Supabase is
the single source of project data.

## Architecture

- **Next.js** (App Router, TypeScript strict, Tailwind) renders the public pages (cached, publishable key only)
  and the authenticated account and dashboard pages (Supabase session via `@supabase/ssr` cookies).
- **Mutations** go through Server Actions, which call Postgres RPCs *with the user's session*, so RLS applies.
- **Supabase Auth**: email + password, with email confirmation required.
- **Postgres**: RLS on every table. Visit state transitions run only in `SECURITY DEFINER` RPCs.
- **Storage**: private buckets. Upload and delete are limited to `developer_admin`. Public delivery goes through an
  authorising `/media/[id]` route that issues short-lived signed URLs.
- **Email**: custom SMTP for auth emails, and a provider API for notifications sent via an outbox table.
- **Bot protection**: Cloudflare Turnstile on signup and enquiries, plus a Postgres rate-limit table.
- **Secrets** stay server-side (`server-only` modules). The Supabase secret key is used only for enquiry
  insertion, the notification worker and the admin provisioning script.

## Roles

`customer` and `developer_admin`, stored in `user_roles`, which no API role can write.
- The signup trigger always assigns `customer` and ignores metadata.
- Roles are looked up on each request rather than read from JWT claims.

**First developer account:**
1. Invite the staff email from the Supabase dashboard. The user sets their own password.
2. Run `select private.grant_developer_admin('<email>');`. The function can only be run by `postgres`/`service_role`.
3. `revoke_developer_admin` is the reverse. No hardcoded passwords, no bypasses.

## Visit workflow

States: `requested`, `confirmed`, `reschedule_proposed`, `declined`, `cancelled`, `completed`.
The transition table is in `src/lib/visits/workflow.ts`, with tests in `workflow.test.ts`. The database RPCs
in `supabase/migrations/20261218000400_visits.sql` enforce the same matrix. The TypeScript copy only decides
which buttons to show. Key rules:

- New requests start as `requested`. Only the developer confirms them, and only at exactly the preferred slot.
  Any other time is a proposal.
- A proposal becomes the appointment only when the customer accepts that specific `proposal_id`.
- A customer change request on a confirmed visit keeps the existing appointment until the developer
  confirms the change, or the visit is cancelled.
- If the customer declines a proposal, the visit returns to `confirmed` (an appointment exists) or to `requested`.
- `complete` is allowed only after the appointment start time has passed.
- Every RPC takes `expected_version` and locks the row; a stale version raises a conflict.
- Duplicates are prevented by an idempotency key plus one active request per customer per project.
- Each change writes customer-visible history (actor, timestamp). Staff notes live in a separate table that has
  no customer policy.

## Data model (Phase 2 migrations)

`app_settings`, `profiles`, `user_roles`, `projects`, `project_configurations`, `amenities`,
`project_amenities`, `project_media`, `visit_requests`, `visit_proposals`, `visit_change_requests`,
`visit_status_history`, `visit_staff_notes`, `general_enquiries`, `notification_outbox`, `rate_limits`.
The TypeScript types in `src/lib/projects/types.ts` and `src/lib/visits/types.ts` mirror these tables.

## Phases

1. **Public website and dashboard layout prototypes.** Done (sample data, guarded).
2. **Auth, schema, RLS, RPC state machine, provisioning script.** Code done, with database tests on PGlite.
   Not yet verified against a real Supabase project (see below).
3. Project management, media uploads, public pages on live data, cache revalidation.
4. Customer visit requests, developer visit management, enquiries, overview counts.
5. Email (SMTP + outbox + retries), security testing, accessibility, launch checklist.

No public deployment, paid services or destructive database changes without approval.

## Blocked or awaiting decisions

- **No real Supabase environment yet.** Docker is not installed, so the local stack can't run, and no hosted
  dev project has been approved. Until one exists, these remain unverified: applying the migrations to real
  Supabase (Postgres 17), the sign-up, verification and reset emails end to end, cookie and session behaviour,
  Storage policies on real Supabase, and generated database types.
- Project folder is inside OneDrive (sync and file-locking risk for `node_modules` / `.next`).
- Earlier plan's design direction and filter list were not available. Current filters: location, bedrooms,
  construction status (no price filter until pricing display is decided).
- To confirm: business timezone (assumed `Asia/Kolkata`), visiting hours and slot length, lead time,
  the one-active-request-per-project rule, MFA for developer accounts, a dashboard Settings page,
  notification recipients, and privacy/consent wording and data retention.
- Still to supply: developer name, phone, WhatsApp, email, office address, real project content and images.
