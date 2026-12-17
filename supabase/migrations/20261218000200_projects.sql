-- Projects, configurations, amenities and media metadata.
-- Visitors (anon) and customers read published projects only. Developers manage everything.
-- Projects are never deleted: archive instead, so visit history keeps its references.

create type public.construction_status as enum ('upcoming', 'under_construction', 'ready_to_move', 'completed');
create type public.publication_status as enum ('draft', 'published', 'unpublished', 'archived');
create type public.media_kind as enum ('cover', 'gallery', 'brochure');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  city text not null default '' check (char_length(city) <= 80),
  locality text not null default '' check (char_length(locality) <= 80),
  overview text not null default '' check (char_length(overview) <= 5000),
  construction_status public.construction_status not null default 'upcoming',
  publication_status public.publication_status not null default 'draft',
  is_featured boolean not null default false,
  featured_rank int,
  accepting_visits boolean not null default false,
  registration_number text check (char_length(registration_number) <= 60),
  cover_media_id uuid,
  brochure_media_id uuid,
  published_at timestamptz,
  archived_at timestamptz,
  version int not null default 1,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_publication_idx on public.projects (publication_status);

create table public.project_configurations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 40),
  bedrooms smallint not null check (bedrooms between 0 and 20),
  area_min numeric(10, 2) check (area_min >= 0),
  area_max numeric(10, 2) check (area_max >= 0),
  area_unit text not null default 'sq ft' check (area_unit in ('sq ft', 'sq m')),
  price_min numeric(14, 2) check (price_min >= 0),
  price_max numeric(14, 2) check (price_max >= 0),
  price_on_request boolean not null default true,
  sort_order int not null default 0,
  check (area_min is null or area_max is null or area_min <= area_max),
  check (price_min is null or price_max is null or price_min <= price_max)
);
create index project_configurations_project_idx on public.project_configurations (project_id);

create table public.amenities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 60),
  icon_key text,
  sort_order int not null default 0
);

create table public.project_amenities (
  project_id uuid not null references public.projects (id) on delete cascade,
  amenity_id uuid not null references public.amenities (id) on delete cascade,
  primary key (project_id, amenity_id)
);

create table public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind public.media_kind not null,
  bucket text not null check (bucket in ('project-images', 'project-brochures')),
  -- Server-generated object path: "<project_id>/<uuid>.<ext>"
  path text not null unique check (char_length(path) <= 300),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  width int check (width > 0),
  height int check (height > 0),
  alt_text text not null default '' check (char_length(alt_text) <= 200),
  caption text check (char_length(caption) <= 200),
  sort_order int not null default 0,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (path like project_id::text || '/%'),
  check (
    (kind = 'brochure' and bucket = 'project-brochures'
      and mime_type = 'application/pdf' and size_bytes <= 26214400)
    or
    (kind <> 'brochure' and bucket = 'project-images'
      and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif') and size_bytes <= 10485760)
  )
);
create index project_media_project_idx on public.project_media (project_id);

alter table public.projects
  add constraint projects_cover_media_fk foreign key (cover_media_id)
    references public.project_media (id) on delete set null,
  add constraint projects_brochure_media_fk foreign key (brochure_media_id)
    references public.project_media (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Project write rules (server-derived fields, slug lock, publish requirements)
-- ---------------------------------------------------------------------------
create function private.projects_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.version := 1;
    new.created_by := (select auth.uid());
    new.created_at := now();
    new.published_at := null;
    new.archived_at := null;
  else
    new.version := old.version + 1;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.published_at := old.published_at;
    new.archived_at := old.archived_at;
    if old.published_at is not null and new.slug <> old.slug then
      raise exception 'The web address cannot change after a project has been published' using errcode = 'RE422';
    end if;
  end if;

  new.updated_at := now();
  new.updated_by := (select auth.uid());

  if new.publication_status = 'published' and (tg_op = 'INSERT' or old.publication_status <> 'published') then
    if btrim(new.overview) = '' or btrim(new.locality) = '' then
      raise exception 'Add an overview and locality before publishing' using errcode = 'RE422';
    end if;
    new.published_at := coalesce(new.published_at, now());
  end if;

  if new.publication_status = 'archived' and (tg_op = 'INSERT' or old.publication_status <> 'archived') then
    new.archived_at := now();
    new.is_featured := false;
    new.accepting_visits := false;
  elsif new.publication_status <> 'archived' then
    new.archived_at := null;
  end if;

  if new.cover_media_id is not null and not exists (
    select 1 from public.project_media m
    where m.id = new.cover_media_id and m.project_id = new.id and m.kind = 'cover'
  ) then
    raise exception 'Cover image must be a cover upload for this project' using errcode = 'RE422';
  end if;
  if new.brochure_media_id is not null and not exists (
    select 1 from public.project_media m
    where m.id = new.brochure_media_id and m.project_id = new.id and m.kind = 'brochure'
  ) then
    raise exception 'Brochure must be a brochure upload for this project' using errcode = 'RE422';
  end if;

  return new;
end $$;
revoke all on function private.projects_before_write() from public;

create trigger projects_before_write before insert or update on public.projects
  for each row execute function private.projects_before_write();

-- Visibility helper for child tables and storage.
create function private.project_is_public(p_project_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project_id and p.publication_status = 'published'
  );
$$;
revoke all on function private.project_is_public(uuid) from public;
grant execute on function private.project_is_public(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.projects enable row level security;
alter table public.project_configurations enable row level security;
alter table public.amenities enable row level security;
alter table public.project_amenities enable row level security;
alter table public.project_media enable row level security;

revoke all on table public.projects, public.project_configurations, public.amenities,
  public.project_amenities, public.project_media from anon, authenticated;

grant select on table public.projects, public.project_configurations, public.amenities,
  public.project_amenities, public.project_media to anon, authenticated;
-- Projects: insert/update only (no delete — archive instead).
grant insert, update on table public.projects to authenticated;
grant insert, update, delete on table public.project_configurations, public.amenities,
  public.project_amenities, public.project_media to authenticated;

-- projects
create policy projects_public_read on public.projects for select to anon, authenticated
  using (publication_status = 'published');
create policy projects_developer_read on public.projects for select to authenticated
  using ((select private.is_developer_admin()));
create policy projects_developer_insert on public.projects for insert to authenticated
  with check ((select private.is_developer_admin()));
create policy projects_developer_update on public.projects for update to authenticated
  using ((select private.is_developer_admin()))
  with check ((select private.is_developer_admin()));

-- child tables: readable when the parent is published; developers manage
create policy project_configurations_read on public.project_configurations for select to anon, authenticated
  using (private.project_is_public(project_id) or (select private.is_developer_admin()));
create policy project_configurations_write on public.project_configurations for all to authenticated
  using ((select private.is_developer_admin()))
  with check ((select private.is_developer_admin()));

create policy amenities_read on public.amenities for select to anon, authenticated using (true);
create policy amenities_write on public.amenities for all to authenticated
  using ((select private.is_developer_admin()))
  with check ((select private.is_developer_admin()));

create policy project_amenities_read on public.project_amenities for select to anon, authenticated
  using (private.project_is_public(project_id) or (select private.is_developer_admin()));
create policy project_amenities_write on public.project_amenities for all to authenticated
  using ((select private.is_developer_admin()))
  with check ((select private.is_developer_admin()));

create policy project_media_read on public.project_media for select to anon, authenticated
  using (private.project_is_public(project_id) or (select private.is_developer_admin()));
create policy project_media_write on public.project_media for all to authenticated
  using ((select private.is_developer_admin()))
  with check ((select private.is_developer_admin()));

-- Default amenity list (reference data, editable by developers).
insert into public.amenities (name, sort_order) values
  ('Clubhouse', 10), ('Swimming pool', 20), ('Fitness centre', 30), ('Children''s play area', 40),
  ('Landscaped garden', 50), ('Covered parking', 60), ('Power backup', 70), ('24/7 security', 80),
  ('Jogging track', 90), ('Lifts', 100);
