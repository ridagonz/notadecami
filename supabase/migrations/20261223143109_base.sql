-- La Nota de Cami, fase 2: usuarios y roles, categorías, noticias, historial, buzón y archivos.

create schema if not exists private;
grant usage on schema private to authenticated, anon, service_role;

create type public.staff_role as enum ('admin', 'editor', 'writer');
create type public.post_status as enum ('draft', 'review', 'published', 'archived');

-- ── Personas del equipo ────────────────────────────────────────────────────
-- Sin rol asignado no hay acceso al panel.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text not null default '',
  role public.staff_role,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create function private.my_role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid()) and active
$$;
create function private.is_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.my_role() in ('admin', 'editor'), false)
$$;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- El rol nunca se lee de user_metadata: ese dato lo puede escribir el propio usuario.
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.keep_one_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'admin' and old.active and (tg_op = 'DELETE' or new.role is distinct from 'admin' or not new.active) then
    perform pg_advisory_xact_lock(hashtext('keep_one_admin'));
    if not exists (select 1 from public.profiles where role = 'admin' and active and id <> old.id) then
      raise exception 'Debe quedar al menos una persona con rol de administrador' using errcode = 'P0001';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger keep_one_admin before update or delete on public.profiles
  for each row execute function private.keep_one_admin();

-- ── Categorías ─────────────────────────────────────────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and slug not in ('admin', 'api', 'ultimas', 'buscar')),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

-- ── Noticias ───────────────────────────────────────────────────────────────
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 5 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  dek text not null default '' check (char_length(dek) <= 400),
  body_html text not null default '',
  category_id uuid not null references public.categories (id) on delete restrict,
  author_id uuid references public.profiles (id) on delete set null,
  byline text not null default 'Equipo La Nota de Cami' check (char_length(byline) <= 120),
  tags text[] not null default '{}',
  cover_path text,
  cover_alt text not null default '',
  cover_credit text not null default '',
  cover_is_ai boolean not null default false,
  sources jsonb not null default '[]' check (jsonb_typeof(sources) = 'array'),
  correction text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  department text not null default '',
  city text not null default '',
  video_url text not null default '' check (video_url = '' or video_url ~ '^https://www\.(instagram|tiktok)\.com/'),
  is_breaking boolean not null default false,
  is_featured boolean not null default false,
  status public.post_status not null default 'draft',
  published_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint published_needs_date check (status <> 'published' or published_at is not null)
);
create index posts_public_idx on public.posts (published_at desc) where status = 'published' and deleted_at is null;
create index posts_category_idx on public.posts (category_id, published_at desc);
create index posts_author_idx on public.posts (author_id);
create index posts_updated_by_idx on public.posts (updated_by);
create index posts_updated_idx on public.posts (updated_at desc);

-- Direcciones anteriores de noticias publicadas, para redirigir con 301.
create table public.post_redirects (
  old_path text primary key,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index post_redirects_post_idx on public.post_redirects (post_id);

create table public.post_versions (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.posts (id) on delete cascade,
  snapshot jsonb not null,
  saved_by uuid references public.profiles (id) on delete set null,
  saved_at timestamptz not null default now()
);
create index post_versions_post_idx on public.post_versions (post_id, saved_at desc);
create index post_versions_saved_by_idx on public.post_versions (saved_by);

-- Reglas que no dependen de la interfaz.
create function private.guard_post() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  is_writer boolean := coalesce(private.my_role() = 'writer', false);
begin
  new.updated_at := clock_timestamp();
  if uid is not null then new.updated_by := uid; end if;

  if tg_op = 'INSERT' then
    new.created_at := now();
    if uid is not null and new.author_id is null then new.author_id := uid; end if;
  else
    new.id := old.id;
    new.created_at := old.created_at;
  end if;

  -- Redacción no decide fechas de publicación, última hora, destacadas ni autoría.
  if is_writer then
    new.is_breaking := false;
    new.is_featured := false;
    new.published_at := null;
    new.author_id := uid;
  end if;

  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;

  if tg_op = 'UPDATE' and old.status = 'published' and old.published_at <= now()
     and (old.slug <> new.slug or old.category_id <> new.category_id) then
    insert into public.post_redirects (old_path, post_id)
    select c.slug || '/' || old.slug, old.id from public.categories c where c.id = old.category_id
    on conflict (old_path) do update set post_id = excluded.post_id;
  end if;
  return new;
end $$;
create trigger guard_post before insert or update on public.posts
  for each row execute function private.guard_post();

create function private.save_version() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ignored text[] := array['updated_at', 'updated_by'];
begin
  if tg_op = 'INSERT' or (to_jsonb(new) - ignored) <> (to_jsonb(old) - ignored) then
    insert into public.post_versions (post_id, snapshot, saved_by) values (new.id, to_jsonb(new), new.updated_by);
  end if;
  return null;
end $$;
create trigger save_version after insert or update on public.posts
  for each row execute function private.save_version();

-- Si cambia la dirección de una categoría, sus noticias publicadas conservan la anterior.
create function private.category_redirects() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.slug <> new.slug then
    insert into public.post_redirects (old_path, post_id)
    select old.slug || '/' || p.slug, p.id from public.posts p
    where p.category_id = old.id and p.status = 'published' and p.published_at <= now()
    on conflict (old_path) do update set post_id = excluded.post_id;
  end if;
  return new;
end $$;
create trigger category_redirects after update on public.categories
  for each row execute function private.category_redirects();

-- Eliminar una categoría obliga a mover sus noticias, todo en una sola operación.
create function public.delete_category(target uuid, move_to uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_editor() then raise exception 'Sin permiso' using errcode = '42501'; end if;
  if target = move_to then raise exception 'Elige una categoría diferente' using errcode = 'P0001'; end if;
  update public.posts set category_id = move_to where category_id = target;
  delete from public.categories where id = target;
end $$;

create function public.reorder_categories(ids uuid[]) returns void
language sql security invoker set search_path = '' as $$
  update public.categories c set position = o.n from unnest(ids) with ordinality as o (id, n) where c.id = o.id
$$;

-- ── Buzón "Envíale una nota a Cami" ────────────────────────────────────────
-- Solo el servidor inserta. La IP se guarda como huella para limitar abusos.
create table public.tips (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  contact text not null check (char_length(contact) between 5 and 160),
  message text not null check (char_length(message) between 10 and 5000),
  file_path text,
  consent_text text not null,
  sender_hash text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
create index tips_created_idx on public.tips (created_at desc);
create index tips_sender_idx on public.tips (sender_hash, created_at desc);

-- ── Permisos ───────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.posts enable row level security;
alter table public.post_redirects enable row level security;
alter table public.post_versions enable row level security;
alter table public.tips enable row level security;

revoke all on public.profiles, public.categories, public.posts, public.post_redirects, public.post_versions, public.tips from anon, authenticated;
grant select on public.categories, public.posts, public.post_redirects to anon, authenticated;
grant insert, update, delete on public.categories, public.posts to authenticated;
grant select on public.profiles, public.post_versions, public.tips to authenticated;
grant update (full_name, role, active) on public.profiles to authenticated;
grant update (handled), delete on public.tips to authenticated;
grant all on public.profiles, public.categories, public.posts, public.post_redirects, public.post_versions, public.tips to service_role;
revoke execute on function public.delete_category (uuid, uuid), public.reorder_categories (uuid[]) from public, anon;
grant execute on function public.delete_category (uuid, uuid), public.reorder_categories (uuid[]) to authenticated;
revoke execute on all functions in schema private from public;
grant execute on function private.my_role (), private.is_editor () to anon, authenticated, service_role;

create policy "equipo lee perfiles" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.my_role()) is not null);
create policy "administración cambia perfiles" on public.profiles for update to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');

create policy "categorías públicas" on public.categories for select to anon, authenticated using (true);
create policy "edición crea categorías" on public.categories for insert to authenticated with check ((select private.is_editor()));
create policy "edición cambia categorías" on public.categories for update to authenticated
  using ((select private.is_editor())) with check ((select private.is_editor()));
create policy "edición elimina categorías" on public.categories for delete to authenticated using ((select private.is_editor()));

create policy "público lee lo publicado" on public.posts for select to anon
  using (status = 'published' and published_at <= now() and deleted_at is null);
create policy "equipo lee según rol" on public.posts for select to authenticated
  using (
    (status = 'published' and published_at <= now() and deleted_at is null)
    or (select private.is_editor())
    or ((select private.my_role()) = 'writer' and author_id = (select auth.uid()))
  );
create policy "equipo crea" on public.posts for insert to authenticated
  with check (
    (select private.is_editor())
    or ((select private.my_role()) = 'writer' and author_id = (select auth.uid()) and status in ('draft', 'review'))
  );
create policy "equipo edita" on public.posts for update to authenticated
  using (
    (select private.is_editor())
    or ((select private.my_role()) = 'writer' and author_id = (select auth.uid()) and status = 'draft')
  )
  with check (
    (select private.is_editor())
    or ((select private.my_role()) = 'writer' and author_id = (select auth.uid()) and status in ('draft', 'review'))
  );
create policy "administración vacía la papelera" on public.posts for delete to authenticated
  using ((select private.my_role()) = 'admin' and deleted_at is not null);

create policy "redirecciones públicas" on public.post_redirects for select to anon, authenticated using (true);
create policy "historial de lo que puedo ver" on public.post_versions for select to authenticated
  using ((select private.is_editor()) or exists (
    select 1 from public.posts p where p.id = post_id and p.author_id = (select auth.uid()) and (select private.my_role()) = 'writer'));

create policy "edición lee el buzón" on public.tips for select to authenticated using ((select private.is_editor()));
create policy "edición marca el buzón" on public.tips for update to authenticated
  using ((select private.is_editor())) with check ((select private.is_editor()));
create policy "administración borra del buzón" on public.tips for delete to authenticated using ((select private.my_role()) = 'admin');

-- ── Archivos ───────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('buzon', 'buzon', false, 4194304, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

create policy "equipo sube imágenes a su carpeta" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.my_role()) is not null and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "equipo ve imágenes" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.my_role()) is not null);
create policy "edición elimina imágenes" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.is_editor()));
create policy "edición lee archivos del buzón" on storage.objects for select to authenticated
  using (bucket_id = 'buzon' and (select private.is_editor()));

-- ── Categorías iniciales (menú aprobado) ───────────────────────────────────
insert into public.categories (name, slug, position) values
  ('Política', 'politica', 1), ('Economía', 'economia', 2), ('Colombia', 'colombia', 3), ('Caribe', 'caribe', 4),
  ('Bogotá', 'bogota', 5), ('Internacional', 'internacional', 6), ('Deportes', 'deportes', 7),
  ('Análisis', 'analisis', 8), ('Resumen semanal', 'resumen-semanal', 9), ('Videos', 'videos', 10);
