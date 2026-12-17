-- Private storage buckets for project media.
-- Bucket limits enforce type and size; a server-side check of file contents
-- (magic bytes) happens before a project_media row is created (Phase 3).
-- Uploads and deletes: developers only. Reads: developers, or anyone when the
-- object belongs to a *published* project — so draft assets are never exposed.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-images', 'project-images', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('project-brochures', 'project-brochures', false, 26214400,
    array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create function private.media_object_is_public(p_bucket text, p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.project_media m
    join public.projects p on p.id = m.project_id
    where m.bucket = p_bucket and m.path = p_path and p.publication_status = 'published'
  );
$$;
revoke all on function private.media_object_is_public(text, text) from public;
grant execute on function private.media_object_is_public(text, text) to anon, authenticated;

create policy project_media_objects_read on storage.objects for select to anon, authenticated
  using (
    bucket_id in ('project-images', 'project-brochures')
    and (private.media_object_is_public(bucket_id, name) or (select private.is_developer_admin()))
  );

create policy project_media_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('project-images', 'project-brochures') and (select private.is_developer_admin()));

create policy project_media_objects_update on storage.objects for update to authenticated
  using (bucket_id in ('project-images', 'project-brochures') and (select private.is_developer_admin()))
  with check (bucket_id in ('project-images', 'project-brochures') and (select private.is_developer_admin()));

create policy project_media_objects_delete on storage.objects for delete to authenticated
  using (bucket_id in ('project-images', 'project-brochures') and (select private.is_developer_admin()));
