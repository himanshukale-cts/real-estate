-- General enquiries, notification outbox, rate limiting.

-- ---------------------------------------------------------------------------
-- General enquiries (guest-friendly; separate from visit requests).
-- Inserted only by server code (service_role) after validation, captcha and
-- rate limiting. Never linked to an account by matching email: `submitted_by`
-- is set only from an authenticated session by the server.
-- ---------------------------------------------------------------------------
create type public.enquiry_status as enum ('new', 'contacted', 'closed');

create table public.general_enquiries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (phone is null or char_length(phone) <= 30),
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  preferred_contact public.contact_method not null default 'email',
  consent_at timestamptz not null,
  source_path text check (char_length(source_path) <= 200),
  status public.enquiry_status not null default 'new',
  submitted_by uuid references auth.users (id) on delete set null,
  handled_by uuid references auth.users (id) on delete set null,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index general_enquiries_status_idx on public.general_enquiries (status, created_at desc);
create trigger general_enquiries_version before update on public.general_enquiries
  for each row execute function private.bump_version();

alter table public.general_enquiries enable row level security;
revoke all on table public.general_enquiries from anon, authenticated;
grant select on table public.general_enquiries to authenticated;
create policy general_enquiries_developer_read on public.general_enquiries for select to authenticated
  using ((select private.is_developer_admin()));

-- ---------------------------------------------------------------------------
-- Notification outbox. Rows are written in the same transaction as the change
-- they describe, so a saved request always has its notifications queued and
-- an email failure can never lose or duplicate the request.
-- `accepted_by_provider` means the provider accepted it — not that it was delivered.
-- ---------------------------------------------------------------------------
create type public.notification_status as enum ('pending', 'sending', 'accepted_by_provider', 'failed', 'dead');

create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  entity_type text not null check (entity_type in ('visit', 'enquiry')),
  entity_id uuid not null,
  recipient_kind text not null check (recipient_kind in ('customer', 'developer')),
  recipient_email text not null,
  template text not null,
  payload jsonb not null default '{}'::jsonb,
  status public.notification_status not null default 'pending',
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text check (char_length(last_error) <= 500),
  provider_message_id text,
  dedupe_key text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notification_outbox_due_idx on public.notification_outbox (status, next_attempt_at);
create trigger notification_outbox_updated_at before update on public.notification_outbox
  for each row execute function private.set_updated_at();

alter table public.notification_outbox enable row level security;
revoke all on table public.notification_outbox from anon, authenticated;
grant select on table public.notification_outbox to authenticated;
create policy notification_outbox_developer_read on public.notification_outbox for select to authenticated
  using ((select private.is_developer_admin()));

-- Queues one notification per developer recipient (from app_settings).
create function private.enqueue_developer_notification(
  p_event text, p_entity_type text, p_entity_id uuid, p_payload jsonb, p_dedupe_base text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
begin
  foreach v_email in array coalesce(
    (select s.developer_notification_emails from public.app_settings s where s.id), '{}'::text[]
  ) loop
    insert into public.notification_outbox
      (event, entity_type, entity_id, recipient_kind, recipient_email, template, payload, dedupe_key)
    values
      (p_event, p_entity_type, p_entity_id, 'developer', v_email, p_event, p_payload,
       p_dedupe_base || ':developer:' || lower(v_email))
    on conflict (dedupe_key) do nothing;
  end loop;
end $$;
revoke all on function private.enqueue_developer_notification(text, text, uuid, jsonb, text) from public;

create function private.enqueue_customer_notification(
  p_event text, p_entity_type text, p_entity_id uuid, p_email text, p_payload jsonb, p_dedupe_base text
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notification_outbox
    (event, entity_type, entity_id, recipient_kind, recipient_email, template, payload, dedupe_key)
  values
    (p_event, p_entity_type, p_entity_id, 'customer', p_email, p_event, p_payload, p_dedupe_base || ':customer')
  on conflict (dedupe_key) do nothing;
end $$;
revoke all on function private.enqueue_customer_notification(text, text, uuid, text, jsonb, text) from public;

-- ---------------------------------------------------------------------------
-- Rate limiting (fixed window). Keys must be hashed by the caller — never store
-- raw IP addresses or emails here.
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  key text not null check (char_length(key) <= 128),
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from anon, authenticated;

create function public.check_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits int;
begin
  insert into public.rate_limits (key, window_start, hits) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  delete from public.rate_limits where window_start < now() - interval '1 day';
  return v_hits <= p_limit;
end $$;
revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

-- ---------------------------------------------------------------------------
-- Enquiry RPCs
-- ---------------------------------------------------------------------------
-- Server-only (service_role): validated input from the enquiry Server Action.
create function public.submit_enquiry(
  p_name text, p_email text, p_phone text, p_message text, p_preferred_contact public.contact_method,
  p_project_id uuid, p_submitted_by uuid, p_source_path text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if p_project_id is not null and not private.project_is_public(p_project_id) then
    p_project_id := null; -- never attach enquiries to unpublished projects
  end if;

  insert into public.general_enquiries
    (project_id, name, email, phone, message, preferred_contact, consent_at, source_path, submitted_by)
  values
    (p_project_id, btrim(p_name), lower(btrim(p_email)), private.clean_text(p_phone, 30), btrim(p_message),
     p_preferred_contact, now(), private.clean_text(p_source_path, 200), p_submitted_by)
  returning id into v_id;

  perform private.enqueue_developer_notification(
    'enquiry_received', 'enquiry', v_id, jsonb_build_object('enquiry_id', v_id), 'enquiry:' || v_id
  );
  return v_id;
end $$;
revoke all on function public.submit_enquiry(text, text, text, text, public.contact_method, uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.submit_enquiry(text, text, text, text, public.contact_method, uuid, uuid, text)
  to service_role;

-- Developer: change enquiry status with conflict detection.
create function public.dev_set_enquiry_status(p_id uuid, p_expected_version int, p_status public.enquiry_status)
returns public.general_enquiries
language plpgsql security definer set search_path = '' as $$
declare
  v public.general_enquiries;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in required' using errcode = 'RE401';
  end if;
  if not private.is_developer_admin() then
    raise exception 'Not allowed' using errcode = 'RE403';
  end if;

  update public.general_enquiries
     set status = p_status, handled_by = (select auth.uid())
   where id = p_id and version = p_expected_version
  returning * into v;

  if not found then
    if exists (select 1 from public.general_enquiries where id = p_id) then
      raise exception 'This enquiry was updated elsewhere. Reload to see the latest version.' using errcode = 'RE409';
    end if;
    raise exception 'Enquiry not found' using errcode = 'RE404';
  end if;
  return v;
end $$;
revoke all on function public.dev_set_enquiry_status(uuid, int, public.enquiry_status) from public, anon;
grant execute on function public.dev_set_enquiry_status(uuid, int, public.enquiry_status) to authenticated;
