-- La Nota de Cami, fase 3: buscador, lo más leído, nota del día y contenido de demostración.

create extension if not exists unaccent with schema extensions;

create function private.plain(value text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(value, '')))
$$;
create function private.search_vector(title text, dek text, body text, tags text[], place text) returns tsvector
language sql immutable parallel safe set search_path = '' as $$
  select setweight(to_tsvector('pg_catalog.spanish', private.plain(title)), 'A')
    || setweight(to_tsvector('pg_catalog.spanish', private.plain(array_to_string(tags, ' ') || ' ' || place)), 'B')
    || setweight(to_tsvector('pg_catalog.spanish', private.plain(dek)), 'C')
    || setweight(to_tsvector('pg_catalog.spanish', private.plain(regexp_replace(body, '<[^>]+>', ' ', 'g'))), 'D')
$$;
grant execute on function private.plain (text), private.search_vector (text, text, text, text[], text) to anon, authenticated, service_role;

alter table public.posts
  -- Si tiene frase y es la más reciente, ocupa "La nota del día".
  add column cami_quote text not null default '' check (char_length(cami_quote) <= 240),
  -- Solo la usa el contenido de demostración: identifica qué borrar y qué ilustración mostrar.
  add column demo_scene text,
  -- Fecha del último cambio que le importa a quien lee: titular, entradilla, cuerpo, fuentes o corrección.
  add column edited_at timestamptz not null default now(),
  add column search tsvector;
create index posts_search_idx on public.posts using gin (search);
create index posts_tags_idx on public.posts using gin (tags);

create or replace function private.guard_post() returns trigger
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

  -- Redacción no decide fechas de publicación, última hora, destacadas, nota del día ni autoría.
  if is_writer then
    new.is_breaking := false;
    new.is_featured := false;
    new.cami_quote := '';
    new.published_at := null;
    new.author_id := uid;
  end if;

  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  new.search := private.search_vector(new.title, new.dek, new.body_html, new.tags, new.department || ' ' || new.city);

  if tg_op = 'INSERT' or (new.title, new.dek, new.body_html, new.sources, new.correction, new.cover_path) is distinct from (old.title, old.dek, old.body_html, old.sources, old.correction, old.cover_path) then
    new.edited_at := new.updated_at;
  else
    new.edited_at := old.edited_at;
  end if;

  if tg_op = 'UPDATE' and old.status = 'published' and old.published_at <= now()
     and (old.slug <> new.slug or old.category_id <> new.category_id) then
    insert into public.post_redirects (old_path, post_id)
    select c.slug || '/' || old.slug, old.id from public.categories c where c.id = old.category_id
    on conflict (old_path) do update set post_id = excluded.post_id;
  end if;
  return new;
end $$;

create or replace function private.save_version() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ignored text[] := array['updated_at', 'updated_by', 'edited_at', 'search'];
begin
  if tg_op = 'INSERT' or (to_jsonb(new) - ignored) <> (to_jsonb(old) - ignored) then
    insert into public.post_versions (post_id, snapshot, saved_by) values (new.id, to_jsonb(new) - 'search', new.updated_by);
  end if;
  return null;
end $$;

-- Busca por palabras completas en español y por fragmentos del titular. RLS decide qué se ve.
create function public.search_posts(q text) returns setof public.posts
language sql stable security invoker set search_path = '' as $$
  select p.* from public.posts p, pg_catalog.websearch_to_tsquery('pg_catalog.spanish', private.plain(q)) query
  where p.status = 'published' and p.published_at <= now() and p.deleted_at is null
    and (p.search @@ query or pg_catalog.strpos(private.plain(p.title), private.plain(q)) > 0)
  order by pg_catalog.ts_rank(p.search, query) desc, p.published_at desc
$$;
revoke execute on function public.search_posts (text) from public;
grant execute on function public.search_posts (text) to anon, authenticated, service_role;

-- Lecturas: una por persona, noticia y día. `visitor` es una huella que cambia a diario; no se guarda la IP.
create table public.post_views (
  post_id uuid not null references public.posts (id) on delete cascade,
  visitor text not null,
  viewed_at timestamptz not null default now(),
  primary key (post_id, visitor)
);
create index post_views_time_idx on public.post_views (viewed_at desc);
alter table public.post_views enable row level security;
revoke all on public.post_views from anon, authenticated;
grant all on public.post_views to service_role;
grant select on public.post_views to authenticated;
create policy "edición lee las visitas" on public.post_views for select to authenticated using ((select private.is_editor()));

create function public.register_view(target uuid, who text) returns void
language sql security invoker set search_path = '' as $$
  insert into public.post_views (post_id, visitor)
  select id, who from public.posts where id = target and status = 'published' and published_at <= now() and deleted_at is null
  on conflict do nothing
$$;
create function public.most_read(total integer default 5) returns table (post_id uuid, views bigint)
language sql stable security invoker set search_path = '' as $$
  select v.post_id, count(*) from public.post_views v
  join public.posts p on p.id = v.post_id and p.status = 'published' and p.published_at <= now() and p.deleted_at is null
  where v.viewed_at > now() - interval '24 hours'
  group by v.post_id order by count(*) desc, max(v.viewed_at) desc limit least(total, 20)
$$;
revoke execute on function public.register_view (uuid, text), public.most_read (integer) from public, anon, authenticated;
grant execute on function public.register_view (uuid, text) to service_role;
grant execute on function public.most_read (integer) to authenticated, service_role;

-- Quita todo el contenido de demostración de una vez.
create function public.delete_demo() returns integer
language plpgsql security invoker set search_path = '' as $$
declare total integer;
begin
  if private.my_role() is distinct from 'admin' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  update public.posts set deleted_at = now() where demo_scene is not null;
  delete from public.posts where demo_scene is not null and deleted_at is not null;
  get diagnostics total = row_count;
  return total;
end $$;
revoke execute on function public.delete_demo () from public, anon;
grant execute on function public.delete_demo () to authenticated;

-- Direcciones que usan las páginas del sitio y no pueden ser categorías.
alter table public.categories drop constraint categories_slug_check;
alter table public.categories add constraint categories_slug_check check (
  slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and slug not in (
    'admin', 'api', 'ultimas', 'buscar', 'vista-previa', 'img', 'quien-es-cami', 'equipo-editorial', 'politica-editorial',
    'politica-de-correcciones', 'contacto', 'pauta', 'privacidad', 'tratamiento-de-datos', 'terminos'));

-- Direcciones anteriores de las categorías.
create table public.category_slugs (
  old_slug text primary key,
  category_id uuid not null references public.categories (id) on delete cascade
);
create index category_slugs_category_idx on public.category_slugs (category_id);
alter table public.category_slugs enable row level security;
revoke all on public.category_slugs from anon, authenticated;
grant select on public.category_slugs to anon, authenticated;
grant all on public.category_slugs to service_role;
create policy "direcciones públicas" on public.category_slugs for select to anon, authenticated using (true);

create or replace function private.category_redirects() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.slug <> new.slug then
    insert into public.category_slugs (old_slug, category_id) values (old.slug, new.id)
    on conflict (old_slug) do update set category_id = excluded.category_id;
    insert into public.post_redirects (old_path, post_id)
    select old.slug || '/' || p.slug, p.id from public.posts p
    where p.category_id = old.id and p.status = 'published' and p.published_at <= now()
    on conflict (old_path) do update set post_id = excluded.post_id;
  end if;
  return new;
end $$;

update public.posts set search = null, edited_at = updated_at; -- Llena el índice de las noticias que ya existan.
