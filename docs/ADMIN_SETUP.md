# Supabase and developer-account setup

For whoever operates the Supabase project. None of these steps happen through the website.

## 1. Environment

1. Create a Supabase project. For development, use either the local stack (`npx supabase start`, which needs
   Docker) or a hosted free project. Production should be a paid plan: free projects pause when idle and
   have limited backups. Creating a paid project needs the client's approval.
2. Apply the migrations in `supabase/migrations/` in order:
   - local: `npx supabase db reset`
   - hosted: `npx supabase link --project-ref <ref>`, then `npx supabase db push`.
3. Copy `.env.example` to `.env.local` and fill it in:
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` come from Project Settings → API.
     Both are public.
   - `SUPABASE_SECRET_KEY` is a **secret** key. Keep it only in `.env.local` and in the host's server
     environment variables. Never give it a `NEXT_PUBLIC_` prefix, commit it, or paste it into chat or tickets.
   - `NEXT_PUBLIC_SITE_URL` is the site's own origin, for example `https://www.example.com`.

## 2. Auth settings (hosted projects)

`supabase/config.jsonc` sets these for the local stack. On a hosted project, set the same values in the
dashboard:

| Setting | Value |
|---|---|
| Site URL | the site origin (`NEXT_PUBLIC_SITE_URL`) |
| Redirect URLs | `<site>/**` |
| Confirm email | **on** |
| Secure password change | on |
| Minimum password length | 10, letters and digits |
| Email templates | paste from `supabase/templates/*.html`: confirmation, recovery, invite, email change |

The templates link to `/auth/confirm?token_hash=…`. On that page the person presses a button to finish, so
email security scanners that pre-open links can't use up the one-time token.

Supabase's built-in email sender is rate-limited and meant for testing only. Before launch, configure custom
SMTP (Auth → SMTP) with a verified sending domain (SPF, DKIM, DMARC). This is Phase 5.

## 3. Creating the first developer account

Public signup only ever creates **customer** accounts:

- A database trigger assigns the role and ignores anything sent in signup metadata.
- `user_roles` has no write permissions for website users.
- Only the service role can run `public.admin_set_developer_admin`.

Nothing on the website can create or promote a developer account, and the code contains no default
passwords or bypasses.

On a trusted machine with `.env.local` filled in:

```bash
# 1. Send an invitation. The person sets their own password from the email link.
npm run admin:developer -- invite staff@yourcompany.example

# 2. After they have accepted the invitation and set a password:
npm run admin:developer -- grant staff@yourcompany.example
```

`grant` refuses accounts whose email isn't confirmed yet.

If you'd rather use the dashboard:

1. Go to Authentication → Users → **Invite user**.
2. Once the person has accepted, open the SQL editor and run
   `select public.admin_set_developer_admin('staff@yourcompany.example');`.

The person then signs in at `/developer/login`. Access is decided by their stored role, not by which login
page they used. A customer who signs in at `/developer/login` is taken to their own account instead.

**Removing access:**

```bash
npm run admin:developer -- revoke staff@yourcompany.example
```

The role is re-read on every request, so dashboard access stops on their next page load.

**Recommended:** turn on MFA (Auth → Multi-factor) for staff accounts. Enforcing it in the app is still an
open decision; see `docs/PLAN.md`.

## 4. Settings

The business timezone, visiting hours, slot length, lead time, booking window and the developer notification
emails are stored in the `app_settings` row, which can be edited in the SQL editor for now. A dashboard settings
page is an open decision.

The timezone defaults to `Asia/Kolkata` and must be a valid IANA name. The same values are also in
`src/config/site.ts` for display, so keep the two in step until settings are read from the database.
