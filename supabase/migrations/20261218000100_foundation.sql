-- Foundation: private helper schema, settings, profiles, protected roles, signup trigger.
--
-- Conventions used in every migration:
--   * RLS is enabled on every table in `public`.
--   * Supabase grants broad default privileges to anon/authenticated; each table
--     revokes them and grants back only what its policies need.
--   * SECURITY DEFINER functions pin `search_path = ''` and fully qualify names.
--   * Functions are not executable by PUBLIC unless granted explicitly.
--   * Application errors use custom SQLSTATEs the app maps to messages:
--       RE401 sign-in required      RE403 not allowed        RE404 not found
--       RE409 stale version         RE422 invalid input      RE423 invalid transition
--       RE424 duplicate active visit request

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create type public.app_role as enum ('customer', 'developer_admin');
create type public.contact_method as enum ('email', 'phone', 'whatsapp');

-- ---------------------------------------------------------------------------
-- Generic triggers
-- ---------------------------------------------------------------------------
create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Optimistic concurrency: every update bumps `version`; callers send the version they saw.
create function private.bump_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end $$;

revoke all on function private.set_updated_at() from public;
revoke all on function private.bump_version() from public;

-- Trims and length-limits optional free text; empty becomes null.
create function private.clean_text(p_value text, p_max int) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if p_value is null or btrim(p_value) = '' then
    return null;
  end if;
  if char_length(btrim(p_value)) > p_max then
    raise exception 'Text is too long (maximum % characters)', p_max using errcode = 'RE422';
  end if;
  return btrim(p_value);
end $$;
revoke all on function private.clean_text(text, int) from public;

-- ---------------------------------------------------------------------------
-- App settings (singleton). Public fields are exposed via get_public_settings().
-- ---------------------------------------------------------------------------
create table public.app_settings (
  id boolean primary key default true check (id),
  business_timezone text not null default 'Asia/Kolkata',
  first_slot time not null default '10:00',
  last_slot time not null default '17:30',
  slot_minutes int not null default 30 check (slot_minutes between 15 and 240),
  min_lead_hours int not null default 24 check (min_lead_hours between 0 and 720),
  max_days_ahead int not null default 60 check (max_days_ahead between 1 and 365),
  developer_notification_emails text[] not null default '{}',
  updated_at timestamptz not null default now(),
  check (first_slot <= last_slot)
);

create function private.validate_app_settings() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.business_timezone) then
    raise exception 'Unknown timezone: %', new.business_timezone using errcode = 'RE422';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function private.validate_app_settings() from public;

create trigger app_settings_validate before insert or update on public.app_settings
  for each row execute function private.validate_app_settings();

insert into public.app_settings default values;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 30),
  preferred_contact public.contact_method not null default 'email',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Roles. No API role can write this table; changes go through
-- admin_set_developer_admin(), which only service_role/postgres can execute.
-- ---------------------------------------------------------------------------
create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'customer',
  updated_at timestamptz not null default now()
);

create function private.current_app_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select r.role from public.user_roles r where r.user_id = (select auth.uid());
$$;

create function private.is_developer_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select private.current_app_role()) = 'developer_admin', false);
$$;

revoke all on function private.current_app_role() from public;
revoke all on function private.is_developer_admin() from public;
-- anon needs these too: policies shared by anon and authenticated evaluate them.
-- They only describe the caller (always null/false for anon).
grant execute on function private.current_app_role() to anon, authenticated;
grant execute on function private.is_developer_admin() to anon, authenticated;

-- RLS: profiles
alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
-- Column-level grant: customers can never write id, timestamps or anything else.
grant update (full_name, phone, preferred_contact) on table public.profiles to authenticated;

create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_developer_admin()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- RLS: user_roles (read-only for everyone through the API)
alter table public.user_roles enable row level security;
revoke all on table public.user_roles from anon, authenticated;
grant select on table public.user_roles to authenticated;
create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_developer_admin()));

-- RLS: app_settings (developer only; public fields via function below)
alter table public.app_settings enable row level security;
revoke all on table public.app_settings from anon, authenticated;
grant select, update on table public.app_settings to authenticated;
create policy app_settings_select on public.app_settings for select to authenticated
  using ((select private.is_developer_admin()));
create policy app_settings_update on public.app_settings for update to authenticated
  using ((select private.is_developer_admin()))
  with check ((select private.is_developer_admin()));

create function public.get_public_settings()
returns table (
  business_timezone text,
  first_slot time,
  last_slot time,
  slot_minutes int,
  min_lead_hours int,
  max_days_ahead int
)
language sql stable security definer set search_path = '' as $$
  select s.business_timezone, s.first_slot, s.last_slot, s.slot_minutes, s.min_lead_hours, s.max_days_ahead
  from public.app_settings s where s.id;
$$;
revoke all on function public.get_public_settings() from public;
grant execute on function public.get_public_settings() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Signup trigger: every new auth user becomes a customer.
-- Any role/admin fields in user-editable metadata are ignored on purpose.
-- ---------------------------------------------------------------------------
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120),
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'phone', '')), 30), '')
  );
  insert into public.user_roles (user_id, role) values (new.id, 'customer');
  return new;
end $$;
revoke all on function private.handle_new_user() from public;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Trusted provisioning: grant or revoke developer access.
-- Executable only by service_role (admin script) and postgres (SQL editor).
-- ---------------------------------------------------------------------------
create function public.admin_set_developer_admin(p_email text, p_grant boolean default true)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid;
  v_confirmed timestamptz;
  v_role public.app_role := case when p_grant then 'developer_admin' else 'customer' end;
begin
  select u.id, u.email_confirmed_at into v_user_id, v_confirmed
  from auth.users u where lower(u.email) = lower(btrim(p_email));

  if v_user_id is null then
    raise exception 'No account exists for %', p_email using errcode = 'RE404';
  end if;
  if p_grant and v_confirmed is null then
    raise exception 'The account for % has not confirmed its email yet', p_email using errcode = 'RE422';
  end if;

  insert into public.user_roles (user_id, role, updated_at) values (v_user_id, v_role, now())
  on conflict (user_id) do update set role = excluded.role, updated_at = now();

  return format('%s now has role %s', p_email, v_role);
end $$;
revoke all on function public.admin_set_developer_admin(text, boolean) from public, anon, authenticated;
grant execute on function public.admin_set_developer_admin(text, boolean) to service_role;
