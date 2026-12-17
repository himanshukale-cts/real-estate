-- Visit requests and the visit workflow.
--
-- Customers and developers have NO direct insert/update/delete on any visit
-- table. Every change goes through the RPCs below, which:
--   1. derive the actor from the session (auth.uid()), never from arguments;
--   2. lock the row and compare `version` (conflicting updates -> RE409);
--   3. allow only the transitions in src/lib/visits/workflow.ts (else RE423);
--   4. write customer-visible history and queue notifications in the same transaction.
-- Staff notes live in a separate table with no customer access at all.

create type public.visit_status as enum
  ('requested', 'confirmed', 'reschedule_proposed', 'declined', 'cancelled', 'completed');
create type public.proposal_status as enum ('pending', 'accepted', 'declined', 'superseded', 'withdrawn');
create type public.change_request_status as enum ('open', 'applied', 'rejected', 'superseded', 'withdrawn');
create type public.actor_role as enum ('customer', 'developer_admin', 'system');

create sequence public.visit_reference_seq start 1001;

create table public.visit_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('SV-' || nextval('public.visit_reference_seq')),
  project_id uuid not null references public.projects (id) on delete restrict,
  project_name_snapshot text not null,
  customer_id uuid not null references auth.users (id) on delete restrict,
  contact_name text not null check (char_length(contact_name) between 1 and 120),
  contact_phone text not null check (char_length(contact_phone) between 5 and 30),
  contact_email text not null,
  party_size smallint not null default 1 check (party_size between 1 and 20),
  message text check (char_length(message) <= 1000),
  status public.visit_status not null default 'requested',
  preferred_start timestamptz not null,
  preferred_end timestamptz not null,
  appointment_start timestamptz,
  appointment_end timestamptz,
  appointment_confirmed_at timestamptz,
  appointment_confirmed_by uuid references auth.users (id) on delete set null,
  idempotency_key uuid not null,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint visit_requests_customer_idempotency_key unique (customer_id, idempotency_key),
  check (preferred_end > preferred_start),
  check ((appointment_start is null) = (appointment_end is null)),
  check (appointment_end is null or appointment_end > appointment_start),
  check (status not in ('confirmed', 'completed') or appointment_start is not null)
);
-- One active request per customer per project (prevents accidental duplicates).
create unique index visit_requests_one_active_per_project on public.visit_requests (customer_id, project_id)
  where status in ('requested', 'confirmed', 'reschedule_proposed');
create index visit_requests_customer_idx on public.visit_requests (customer_id, created_at desc);
create index visit_requests_project_idx on public.visit_requests (project_id);
create index visit_requests_status_idx on public.visit_requests (status, created_at desc);
create trigger visit_requests_version before update on public.visit_requests
  for each row execute function private.bump_version();

create table public.visit_proposals (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visit_requests (id) on delete cascade,
  proposed_start timestamptz not null,
  proposed_end timestamptz not null check (proposed_end > proposed_start),
  proposed_by uuid references auth.users (id) on delete set null,
  status public.proposal_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create unique index visit_proposals_one_pending on public.visit_proposals (visit_id) where status = 'pending';

create table public.visit_change_requests (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visit_requests (id) on delete cascade,
  preferred_start timestamptz not null,
  preferred_end timestamptz not null check (preferred_end > preferred_start),
  reason text check (char_length(reason) <= 500),
  status public.change_request_status not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null
);
create unique index visit_change_requests_one_open on public.visit_change_requests (visit_id) where status = 'open';

-- Customer-visible history. Written only by the RPCs.
create table public.visit_status_history (
  id bigint generated always as identity primary key,
  visit_id uuid not null references public.visit_requests (id) on delete cascade,
  event text not null,
  from_status public.visit_status,
  to_status public.visit_status not null,
  actor_id uuid references auth.users (id) on delete set null,
  actor_role public.actor_role not null,
  customer_message text check (char_length(customer_message) <= 500),
  created_at timestamptz not null default now()
);
create index visit_status_history_visit_idx on public.visit_status_history (visit_id, id);

-- Staff-only notes. No customer policy exists, so customers can never read them.
create table public.visit_staff_notes (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visit_requests (id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index visit_staff_notes_visit_idx on public.visit_staff_notes (visit_id, created_at);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.visit_requests enable row level security;
alter table public.visit_proposals enable row level security;
alter table public.visit_change_requests enable row level security;
alter table public.visit_status_history enable row level security;
alter table public.visit_staff_notes enable row level security;

revoke all on table public.visit_requests, public.visit_proposals, public.visit_change_requests,
  public.visit_status_history, public.visit_staff_notes from anon, authenticated;
revoke all on sequence public.visit_reference_seq from anon, authenticated;

grant select on table public.visit_requests, public.visit_proposals, public.visit_change_requests,
  public.visit_status_history to authenticated;
grant select, insert on table public.visit_staff_notes to authenticated;

create function private.owns_visit(p_visit_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.visit_requests v where v.id = p_visit_id and v.customer_id = (select auth.uid())
  );
$$;
revoke all on function private.owns_visit(uuid) from public;
grant execute on function private.owns_visit(uuid) to authenticated;

create policy visit_requests_read on public.visit_requests for select to authenticated
  using (customer_id = (select auth.uid()) or (select private.is_developer_admin()));
create policy visit_proposals_read on public.visit_proposals for select to authenticated
  using (private.owns_visit(visit_id) or (select private.is_developer_admin()));
create policy visit_change_requests_read on public.visit_change_requests for select to authenticated
  using (private.owns_visit(visit_id) or (select private.is_developer_admin()));
create policy visit_status_history_read on public.visit_status_history for select to authenticated
  using (private.owns_visit(visit_id) or (select private.is_developer_admin()));

create policy visit_staff_notes_read on public.visit_staff_notes for select to authenticated
  using ((select private.is_developer_admin()));
create policy visit_staff_notes_insert on public.visit_staff_notes for insert to authenticated
  with check ((select private.is_developer_admin()) and author_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Validates a slot in the business timezone and returns its UTC bounds.
create function private.validated_slot(
  p_date date, p_time time, p_min_lead interval,
  out slot_start timestamptz, out slot_end timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.app_settings;
begin
  select * into s from public.app_settings where id;
  if p_date is null or p_time is null then
    raise exception 'Choose a date and time' using errcode = 'RE422';
  end if;
  if p_time < s.first_slot or p_time > s.last_slot
     or (extract(epoch from (p_time - s.first_slot))::int % (s.slot_minutes * 60)) <> 0 then
    raise exception 'That time is outside visiting hours' using errcode = 'RE422';
  end if;
  slot_start := (p_date + p_time) at time zone s.business_timezone;
  slot_end := slot_start + make_interval(mins => s.slot_minutes);
  if slot_start < now() + p_min_lead then
    raise exception 'That time is in the past or too soon' using errcode = 'RE422';
  end if;
  if slot_start > now() + make_interval(days => s.max_days_ahead) then
    raise exception 'That date is too far ahead' using errcode = 'RE422';
  end if;
end $$;
revoke all on function private.validated_slot(date, time, interval) from public;

create function private.customer_lead() returns interval
language sql stable security definer set search_path = '' as $$
  select make_interval(hours => s.min_lead_hours) from public.app_settings s where s.id;
$$;
revoke all on function private.customer_lead() from public;

-- Locks a visit for the given actor, enforcing ownership and version.
create function private.lock_visit(p_visit_id uuid, p_expected_version int, p_actor public.actor_role)
returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = 'RE401';
  end if;

  if p_actor = 'developer_admin' then
    if not private.is_developer_admin() then
      raise exception 'Not allowed' using errcode = 'RE403';
    end if;
    select * into v from public.visit_requests where id = p_visit_id for update;
  else
    -- Another customer's visit is indistinguishable from a missing one.
    select * into v from public.visit_requests where id = p_visit_id and customer_id = v_uid for update;
  end if;

  if not found then
    raise exception 'Visit request not found' using errcode = 'RE404';
  end if;
  if p_expected_version is null or v.version <> p_expected_version then
    raise exception 'This visit was updated elsewhere. Reload to see the latest version.' using errcode = 'RE409';
  end if;
  return v;
end $$;
revoke all on function private.lock_visit(uuid, int, public.actor_role) from public;

create function private.log_visit_event(
  p_visit public.visit_requests, p_event text, p_from public.visit_status, p_to public.visit_status,
  p_actor public.actor_role, p_message text, p_notify text, p_notification text
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint;
  v_payload jsonb;
begin
  insert into public.visit_status_history (visit_id, event, from_status, to_status, actor_id, actor_role, customer_message)
  values (p_visit.id, p_event, p_from, p_to, (select auth.uid()), p_actor, p_message)
  returning id into v_id;

  v_payload := jsonb_build_object('visit_id', p_visit.id, 'history_id', v_id);
  if p_notify in ('customer', 'both') then
    perform private.enqueue_customer_notification(
      p_notification, 'visit', p_visit.id, p_visit.contact_email, v_payload, 'visit:' || p_visit.id || ':' || v_id);
  end if;
  if p_notify in ('developer', 'both') then
    perform private.enqueue_developer_notification(
      p_notification, 'visit', p_visit.id, v_payload, 'visit:' || p_visit.id || ':' || v_id);
  end if;
  return v_id;
end $$;
revoke all on function private.log_visit_event(public.visit_requests, text, public.visit_status, public.visit_status,
  public.actor_role, text, text, text) from public;

-- Closes any pending proposal / open change request when a visit leaves the active flow.
create function private.close_open_items(p_visit_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.visit_proposals set status = 'withdrawn', responded_at = now()
   where visit_id = p_visit_id and status = 'pending';
  update public.visit_change_requests set status = 'withdrawn', resolved_at = now(), resolved_by = (select auth.uid())
   where visit_id = p_visit_id and status = 'open';
$$;
revoke all on function private.close_open_items(uuid) from public;

-- ---------------------------------------------------------------------------
-- Customer RPCs
-- ---------------------------------------------------------------------------
create function public.request_visit(
  p_project_id uuid, p_date date, p_time time, p_contact_name text, p_contact_phone text,
  p_party_size int, p_message text, p_idempotency_key uuid
) returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_confirmed timestamptz;
  v_project public.projects;
  v_slot record;
  v_visit public.visit_requests;
  v_constraint text;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = 'RE401';
  end if;
  if private.current_app_role() is distinct from 'customer' then
    raise exception 'Only customer accounts can request site visits' using errcode = 'RE403';
  end if;
  select u.email, u.email_confirmed_at into v_email, v_confirmed from auth.users u where u.id = v_uid;
  if v_confirmed is null then
    raise exception 'Verify your email address before requesting a visit' using errcode = 'RE403';
  end if;
  if p_idempotency_key is null then
    raise exception 'Missing request key' using errcode = 'RE422';
  end if;

  -- Replay of the same submission (double-click, retry): return the original.
  select * into v_visit from public.visit_requests where customer_id = v_uid and idempotency_key = p_idempotency_key;
  if found then
    return v_visit;
  end if;

  select * into v_project from public.projects
   where id = p_project_id and publication_status = 'published' and accepting_visits
   for share;
  if not found then
    raise exception 'This project is not accepting visit requests' using errcode = 'RE422';
  end if;

  if char_length(btrim(coalesce(p_contact_name, ''))) not between 1 and 120 then
    raise exception 'Enter your name' using errcode = 'RE422';
  end if;
  if char_length(btrim(coalesce(p_contact_phone, ''))) not between 5 and 30 then
    raise exception 'Enter a valid phone number' using errcode = 'RE422';
  end if;
  if p_party_size is null or p_party_size not between 1 and 20 then
    raise exception 'Number of visitors must be between 1 and 20' using errcode = 'RE422';
  end if;

  select * into v_slot from private.validated_slot(p_date, p_time, private.customer_lead());

  begin
    insert into public.visit_requests (
      project_id, project_name_snapshot, customer_id, contact_name, contact_phone, contact_email,
      party_size, message, preferred_start, preferred_end, idempotency_key
    ) values (
      v_project.id, v_project.name, v_uid, btrim(p_contact_name), btrim(p_contact_phone), v_email,
      p_party_size, private.clean_text(p_message, 1000), v_slot.slot_start, v_slot.slot_end, p_idempotency_key
    ) returning * into v_visit;
  exception when unique_violation then
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint = 'visit_requests_customer_idempotency_key' then
      select * into v_visit from public.visit_requests where customer_id = v_uid and idempotency_key = p_idempotency_key;
      return v_visit;
    end if;
    raise exception 'You already have an active visit request for this project' using errcode = 'RE424';
  end;

  perform private.log_visit_event(v_visit, 'Visit requested', null, 'requested', 'customer', null,
    'both', 'visit_requested');
  return v_visit;
end $$;

create function public.customer_cancel_visit(p_visit_id uuid, p_expected_version int, p_reason text default null)
returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'customer');
  if v.status not in ('requested', 'confirmed', 'reschedule_proposed') then
    raise exception 'This visit can no longer be cancelled' using errcode = 'RE423';
  end if;
  perform private.close_open_items(v.id);
  update public.visit_requests set status = 'cancelled' where id = v.id returning * into v_new;
  perform private.log_visit_event(v_new, 'Visit cancelled', v.status, 'cancelled', 'customer',
    private.clean_text(p_reason, 500), 'developer', 'visit_cancelled_by_customer');
  return v_new;
end $$;

create function public.customer_request_change(
  p_visit_id uuid, p_expected_version int, p_date date, p_time time, p_reason text default null
) returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
  v_slot record;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'customer');
  select * into v_slot from private.validated_slot(p_date, p_time, private.customer_lead());

  if v.status = 'requested' then
    update public.visit_requests set preferred_start = v_slot.slot_start, preferred_end = v_slot.slot_end
     where id = v.id returning * into v_new;
    perform private.log_visit_event(v_new, 'Preferred time changed', 'requested', 'requested', 'customer',
      private.clean_text(p_reason, 500), 'developer', 'visit_preference_changed');
  elsif v.status = 'confirmed' then
    if exists (select 1 from public.visit_change_requests where visit_id = v.id and status = 'open') then
      raise exception 'You already have a change request waiting for a response' using errcode = 'RE423';
    end if;
    insert into public.visit_change_requests (visit_id, preferred_start, preferred_end, reason)
    values (v.id, v_slot.slot_start, v_slot.slot_end, private.clean_text(p_reason, 500));
    -- Touch the row so the version changes; the confirmed appointment is NOT modified.
    update public.visit_requests set updated_at = now() where id = v.id returning * into v_new;
    perform private.log_visit_event(v_new, 'Different time requested', 'confirmed', 'confirmed', 'customer',
      private.clean_text(p_reason, 500), 'developer', 'visit_change_requested');
  else
    raise exception 'A different time cannot be requested for this visit' using errcode = 'RE423';
  end if;
  return v_new;
end $$;

create function public.customer_respond_to_proposal(
  p_visit_id uuid, p_expected_version int, p_proposal_id uuid, p_accept boolean
) returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
  p public.visit_proposals;
  v_to public.visit_status;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'customer');
  if v.status <> 'reschedule_proposed' then
    raise exception 'There is no proposed time to respond to' using errcode = 'RE423';
  end if;
  select * into p from public.visit_proposals
   where id = p_proposal_id and visit_id = v.id and status = 'pending'
   for update;
  if not found then
    raise exception 'That proposed time is no longer available' using errcode = 'RE423';
  end if;

  if p_accept then
    if p.proposed_start <= now() then
      raise exception 'That proposed time has already passed' using errcode = 'RE423';
    end if;
    update public.visit_proposals set status = 'accepted', responded_at = now() where id = p.id;
    update public.visit_requests
       set status = 'confirmed', appointment_start = p.proposed_start, appointment_end = p.proposed_end,
           appointment_confirmed_at = now(), appointment_confirmed_by = (select auth.uid())
     where id = v.id returning * into v_new;
    perform private.log_visit_event(v_new, 'Proposed time accepted', 'reschedule_proposed', 'confirmed',
      'customer', null, 'developer', 'visit_proposal_accepted');
  else
    update public.visit_proposals set status = 'declined', responded_at = now() where id = p.id;
    -- An existing appointment stays valid; otherwise the request goes back for review.
    v_to := case when v.appointment_start is not null then 'confirmed' else 'requested' end;
    update public.visit_requests set status = v_to where id = v.id returning * into v_new;
    perform private.log_visit_event(v_new, 'Proposed time declined', 'reschedule_proposed', v_to,
      'customer', null, 'developer', 'visit_proposal_declined');
  end if;
  return v_new;
end $$;

-- ---------------------------------------------------------------------------
-- Developer RPCs
-- ---------------------------------------------------------------------------
create function public.dev_confirm_visit(p_visit_id uuid, p_expected_version int)
returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'developer_admin');
  if v.status <> 'requested' then
    raise exception 'Only new requests can be confirmed this way' using errcode = 'RE423';
  end if;
  if v.preferred_start <= now() then
    raise exception 'The preferred time has passed. Propose another time instead.' using errcode = 'RE423';
  end if;
  update public.visit_requests
     set status = 'confirmed', appointment_start = v.preferred_start, appointment_end = v.preferred_end,
         appointment_confirmed_at = now(), appointment_confirmed_by = (select auth.uid())
   where id = v.id returning * into v_new;
  perform private.log_visit_event(v_new, 'Visit confirmed', 'requested', 'confirmed', 'developer_admin', null,
    'customer', 'visit_confirmed');
  return v_new;
end $$;

create function public.dev_propose_time(
  p_visit_id uuid, p_expected_version int, p_date date, p_time time, p_message text default null
) returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
  v_slot record;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'developer_admin');
  if v.status not in ('requested', 'confirmed', 'reschedule_proposed') then
    raise exception 'A new time cannot be proposed for this visit' using errcode = 'RE423';
  end if;
  select * into v_slot from private.validated_slot(p_date, p_time, interval '0');
  if v.appointment_start = v_slot.slot_start then
    raise exception 'That is already the confirmed appointment time' using errcode = 'RE422';
  end if;

  update public.visit_proposals set status = 'superseded', responded_at = now()
   where visit_id = v.id and status = 'pending';
  update public.visit_change_requests set status = 'superseded', resolved_at = now(), resolved_by = (select auth.uid())
   where visit_id = v.id and status = 'open';
  insert into public.visit_proposals (visit_id, proposed_start, proposed_end, proposed_by)
  values (v.id, v_slot.slot_start, v_slot.slot_end, (select auth.uid()));

  -- Any existing appointment is left untouched until the customer accepts.
  update public.visit_requests set status = 'reschedule_proposed' where id = v.id returning * into v_new;
  perform private.log_visit_event(v_new, 'New time proposed', v.status, 'reschedule_proposed', 'developer_admin',
    private.clean_text(p_message, 500), 'customer', 'visit_time_proposed');
  return v_new;
end $$;

create function public.dev_decline_visit(p_visit_id uuid, p_expected_version int, p_message text)
returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
  v_message text := private.clean_text(p_message, 500);
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'developer_admin');
  if not (v.status = 'requested' or (v.status = 'reschedule_proposed' and v.appointment_start is null)) then
    raise exception 'This visit cannot be declined. Cancel it instead.' using errcode = 'RE423';
  end if;
  if v_message is null then
    raise exception 'Add a message explaining why the request is declined' using errcode = 'RE422';
  end if;
  perform private.close_open_items(v.id);
  update public.visit_requests set status = 'declined' where id = v.id returning * into v_new;
  perform private.log_visit_event(v_new, 'Request declined', v.status, 'declined', 'developer_admin', v_message,
    'customer', 'visit_declined');
  return v_new;
end $$;

create function public.dev_cancel_visit(p_visit_id uuid, p_expected_version int, p_message text default null)
returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'developer_admin');
  if v.status not in ('requested', 'confirmed', 'reschedule_proposed') then
    raise exception 'This visit is not active' using errcode = 'RE423';
  end if;
  perform private.close_open_items(v.id);
  update public.visit_requests set status = 'cancelled' where id = v.id returning * into v_new;
  perform private.log_visit_event(v_new, 'Visit cancelled', v.status, 'cancelled', 'developer_admin',
    private.clean_text(p_message, 500), 'customer', 'visit_cancelled_by_developer');
  return v_new;
end $$;

create function public.dev_complete_visit(p_visit_id uuid, p_expected_version int)
returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'developer_admin');
  if v.status <> 'confirmed' or v.appointment_start is null or v.appointment_start > now() then
    raise exception 'Only confirmed visits whose appointment has started can be completed' using errcode = 'RE423';
  end if;
  perform private.close_open_items(v.id);
  update public.visit_requests set status = 'completed' where id = v.id returning * into v_new;
  perform private.log_visit_event(v_new, 'Visit completed', 'confirmed', 'completed', 'developer_admin', null,
    'none', 'visit_completed');
  return v_new;
end $$;

create function public.dev_confirm_change(p_visit_id uuid, p_expected_version int)
returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
  c public.visit_change_requests;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'developer_admin');
  if v.status <> 'confirmed' then
    raise exception 'There is no change request to confirm' using errcode = 'RE423';
  end if;
  select * into c from public.visit_change_requests where visit_id = v.id and status = 'open' for update;
  if not found then
    raise exception 'There is no change request to confirm' using errcode = 'RE423';
  end if;
  if c.preferred_start <= now() then
    raise exception 'The requested time has passed. Propose another time instead.' using errcode = 'RE423';
  end if;
  update public.visit_change_requests set status = 'applied', resolved_at = now(), resolved_by = (select auth.uid())
   where id = c.id;
  update public.visit_requests
     set preferred_start = c.preferred_start, preferred_end = c.preferred_end,
         appointment_start = c.preferred_start, appointment_end = c.preferred_end,
         appointment_confirmed_at = now(), appointment_confirmed_by = (select auth.uid())
   where id = v.id returning * into v_new;
  perform private.log_visit_event(v_new, 'Visit rescheduled', 'confirmed', 'confirmed', 'developer_admin', null,
    'customer', 'visit_rescheduled');
  return v_new;
end $$;

create function public.dev_reject_change(p_visit_id uuid, p_expected_version int, p_message text default null)
returns public.visit_requests
language plpgsql security definer set search_path = '' as $$
declare
  v public.visit_requests;
  v_new public.visit_requests;
begin
  v := private.lock_visit(p_visit_id, p_expected_version, 'developer_admin');
  if v.status <> 'confirmed' then
    raise exception 'There is no change request to respond to' using errcode = 'RE423';
  end if;
  update public.visit_change_requests set status = 'rejected', resolved_at = now(), resolved_by = (select auth.uid())
   where visit_id = v.id and status = 'open';
  if not found then
    raise exception 'There is no change request to respond to' using errcode = 'RE423';
  end if;
  update public.visit_requests set updated_at = now() where id = v.id returning * into v_new;
  perform private.log_visit_event(v_new, 'Change not possible — original appointment kept', 'confirmed', 'confirmed',
    'developer_admin', private.clean_text(p_message, 500), 'customer', 'visit_change_rejected');
  return v_new;
end $$;

-- ---------------------------------------------------------------------------
-- Execute grants: RPCs are callable only by signed-in users (they re-check roles).
-- ---------------------------------------------------------------------------
revoke all on function
  public.request_visit(uuid, date, time, text, text, int, text, uuid),
  public.customer_cancel_visit(uuid, int, text),
  public.customer_request_change(uuid, int, date, time, text),
  public.customer_respond_to_proposal(uuid, int, uuid, boolean),
  public.dev_confirm_visit(uuid, int),
  public.dev_propose_time(uuid, int, date, time, text),
  public.dev_decline_visit(uuid, int, text),
  public.dev_cancel_visit(uuid, int, text),
  public.dev_complete_visit(uuid, int),
  public.dev_confirm_change(uuid, int),
  public.dev_reject_change(uuid, int, text)
from public, anon;

grant execute on function
  public.request_visit(uuid, date, time, text, text, int, text, uuid),
  public.customer_cancel_visit(uuid, int, text),
  public.customer_request_change(uuid, int, date, time, text),
  public.customer_respond_to_proposal(uuid, int, uuid, boolean),
  public.dev_confirm_visit(uuid, int),
  public.dev_propose_time(uuid, int, date, time, text),
  public.dev_decline_visit(uuid, int, text),
  public.dev_cancel_visit(uuid, int, text),
  public.dev_complete_visit(uuid, int),
  public.dev_confirm_change(uuid, int),
  public.dev_reject_change(uuid, int, text)
to authenticated;
