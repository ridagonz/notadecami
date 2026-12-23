-- La Nota de Cami, fase 4: portada editable, carrusel, pauta, boletín, eventos para n8n y tarea de cada minuto.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;

-- ── Portada ────────────────────────────────────────────────────────────────
-- Una sola fila, de lectura pública: aquí no van claves.
create table public.site_settings (
  id boolean primary key default true check (id),
  home_blocks jsonb not null default '[]' check (jsonb_typeof(home_blocks) = 'array' and pg_column_size(home_blocks) < 20000),
  carousel uuid[] not null default '{}',
  -- Categoría que alimenta "La nota del día" cuando ninguna noticia tiene frase de Cami.
  note_category uuid references public.categories (id) on delete set null,
  newsletter_active boolean not null default false
);
insert into public.site_settings (note_category) values ((select id from public.categories where slug = 'colombia'));
create index site_settings_category_idx on public.site_settings (note_category);

-- Define qué noticias visibles van en el carrusel y en qué orden. Las programadas conservan su marca.
create function public.set_carousel(ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_editor() then raise exception 'Sin permiso' using errcode = '42501'; end if;
  update public.posts set is_featured = (id = any (ids))
  where is_featured <> (id = any (ids)) and status = 'published' and published_at <= now() and deleted_at is null;
  update public.site_settings set carousel = ids where id;
end $$;

-- ── Pauta ──────────────────────────────────────────────────────────────────
create table public.ads (
  id uuid primary key default gen_random_uuid(),
  advertiser text not null check (char_length(advertiser) between 2 and 120),
  placement text not null check (placement in ('superior', 'carrusel', 'bloques', 'lateral', 'noticia')),
  link text not null check (link ~ '^https://' and char_length(link) <= 1000),
  alt text not null check (char_length(alt) between 3 and 300),
  image_path text not null,
  width integer not null check (width between 1 and 6000),
  height integer not null check (height between 1 and 6000),
  mobile_path text,
  mobile_width integer check (mobile_width between 1 and 6000),
  mobile_height integer check (mobile_height between 1 and 6000),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint ads_dates check (ends_at > starts_at),
  constraint ads_mobile check (num_nonnulls(mobile_path, mobile_width, mobile_height) in (0, 3))
);
create index ads_live_idx on public.ads (placement, ends_at) where active;

-- Contenido pagado escrito como noticia: el nombre del anunciante obliga a mostrar la etiqueta.
alter table public.posts add column sponsor text not null default '' check (char_length(sponsor) <= 120);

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

  -- Redacción no decide fechas de publicación, última hora, destacadas, nota del día, patrocinio ni autoría.
  if is_writer then
    new.is_breaking := false;
    new.is_featured := false;
    new.cami_quote := '';
    new.sponsor := case when tg_op = 'UPDATE' then old.sponsor else '' end;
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

-- ── Integración con n8n, Braze o HubSpot ───────────────────────────────────
-- Una sola fila que solo lee el servidor: contiene claves.
create table public.integrations (
  id boolean primary key default true check (id),
  webhook_url text not null default '' check (char_length(webhook_url) <= 1000),
  webhook_active boolean not null default false,
  webhook_secret text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  site_url text not null default '',
  task_token text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  last_run_at timestamptz,
  constraint webhook_needs_url check (not webhook_active or webhook_url <> '')
);
insert into public.integrations default values;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  attempts integer not null default 0,
  next_try_at timestamptz not null default now(),
  delivered_at timestamptz,
  last_error text
);
create index events_pending_idx on public.events (next_try_at) where delivered_at is null;
create index events_created_idx on public.events (created_at desc);

-- Lo ya anunciado, para no avisar dos veces ni tocar la noticia mientras alguien la edita.
create table public.post_announcements (
  post_id uuid primary key references public.posts (id) on delete cascade,
  edited_at timestamptz not null
);
insert into public.post_announcements select id, edited_at from public.posts
where status = 'published' and published_at <= now() and deleted_at is null;

-- Sin conexión activa no se acumula nada.
create function public.emit_event(kind text, data jsonb) returns void
language sql security invoker set search_path = '' as $$
  insert into public.events (type, payload) select kind, data from public.integrations where webhook_active
$$;

create function private.announce() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  total integer := 0;
  item record;
begin
  for item in
    with live as (
      select p.id, p.edited_at from public.posts p
      where p.status = 'published' and p.published_at <= now() and p.deleted_at is null and p.demo_scene is null
    ), fresh as (
      insert into public.post_announcements (post_id, edited_at) select id, edited_at from live
      on conflict (post_id) do update set edited_at = excluded.edited_at where public.post_announcements.edited_at < excluded.edited_at
      returning post_id, xmax = 0 as is_new
    )
    select f.is_new, p.id, p.title, p.dek, p.slug, p.published_at, p.edited_at, p.cover_path, p.tags, p.byline, p.sponsor, c.name as category, c.slug as category_slug
    from fresh f join public.posts p on p.id = f.post_id join public.categories c on c.id = p.category_id
  loop
    total := total + 1;
    perform public.emit_event(case when item.is_new then 'noticia.publicada' else 'noticia.actualizada' end, jsonb_build_object(
      'id', item.id, 'titulo', item.title, 'entradilla', item.dek, 'categoria', item.category, 'etiquetas', item.tags, 'firma', item.byline,
      'patrocinador', nullif(item.sponsor, ''), 'imagen', item.cover_path, 'publicada', item.published_at, 'actualizada', item.edited_at,
      'url', (select site_url from public.integrations) || '/' || item.category_slug || '/' || item.slug));
  end loop;
  return total;
end $$;

-- Reserva los avisos pendientes para que dos envíos simultáneos no los repitan. Reintenta 8 veces, cada vez más espaciado.
create function public.claim_events(total integer) returns setof public.events
language sql security invoker set search_path = '' as $$
  update public.events e set attempts = e.attempts + 1, next_try_at = now() + interval '2 minutes' * power(2, e.attempts)
  where e.id in (
    select id from public.events
    where delivered_at is null and attempts < 8 and next_try_at <= now() and exists (select 1 from public.integrations where webhook_active)
    order by created_at limit least(total, 20) for update skip locked)
  returning e.*
$$;

-- ── Boletín ────────────────────────────────────────────────────────────────
create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed')),
  source text not null,
  consent_text text not null,
  sender_hash text not null,
  token uuid not null unique default gen_random_uuid(),
  requested_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz
);
create index subscribers_requested_idx on public.subscribers (requested_at desc);
create index subscribers_sender_idx on public.subscribers (sender_hash, requested_at);

-- Responde lo mismo exista o no el correo: nadie puede averiguar quién está suscrito.
create function public.subscribe(mail text, origin text, consent text, sender text) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  current public.subscribers;
  config public.integrations;
begin
  if not (select newsletter_active from public.site_settings) then return 'closed'; end if;
  perform pg_advisory_xact_lock(hashtext('boletin:' || sender));
  if (select count(*) from public.subscribers where sender_hash = sender and requested_at > now() - interval '1 hour') >= 5 then return 'limited'; end if;
  insert into public.subscribers (email, source, consent_text, sender_hash) values (lower(mail), origin, consent, sender)
  on conflict (email) do update set status = 'pending', source = excluded.source, consent_text = excluded.consent_text, sender_hash = excluded.sender_hash,
    requested_at = now(), confirmed_at = null, unsubscribed_at = null,
    token = case when public.subscribers.status = 'unsubscribed' then gen_random_uuid() else public.subscribers.token end
  where public.subscribers.status = 'unsubscribed' or (public.subscribers.status = 'pending' and public.subscribers.requested_at < now() - interval '10 minutes')
  returning * into current;
  if current.id is not null then
    select * into config from public.integrations;
    perform public.emit_event('boletin.por_confirmar', jsonb_build_object('correo', current.email, 'origen', current.source,
      'enlace_confirmacion', config.site_url || '/boletin/confirmar?t=' || current.token));
  end if;
  return 'ok';
end $$;

create function public.confirm_subscription(tok uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare current public.subscribers;
begin
  update public.subscribers set status = 'confirmed', confirmed_at = now()
  where token = tok and status = 'pending' and requested_at > now() - interval '7 days' returning * into current;
  if current.id is null then return exists (select 1 from public.subscribers where token = tok and status = 'confirmed'); end if;
  perform public.emit_event('boletin.confirmado', jsonb_build_object('correo', current.email, 'origen', current.source, 'autorizacion', current.consent_text,
    'solicitado', current.requested_at, 'confirmado', current.confirmed_at,
    'enlace_baja', (select site_url from public.integrations) || '/boletin/salir?t=' || current.token));
  return true;
end $$;

create function public.unsubscribe(tok uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare current public.subscribers;
begin
  update public.subscribers set status = 'unsubscribed', unsubscribed_at = now() where token = tok and status <> 'unsubscribed' returning * into current;
  if current.id is null then return exists (select 1 from public.subscribers where token = tok); end if;
  perform public.emit_event('boletin.baja', jsonb_build_object('correo', current.email, 'fecha', current.unsubscribed_at));
  return true;
end $$;

-- El boletín depende del canal que envía los correos: sin él no se puede activar, y si se desconecta se apaga.
create function private.guard_settings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.newsletter_active and not old.newsletter_active and not exists (select 1 from public.integrations where webhook_active and site_url <> '') then
    raise exception 'Conecta primero el canal que envía los correos, en Integraciones' using errcode = 'P0001';
  end if;
  if new.newsletter_active <> old.newsletter_active and (select auth.uid()) is not null and private.my_role() is distinct from 'admin' then
    raise exception 'Solo administración activa el boletín' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_settings before update on public.site_settings for each row execute function private.guard_settings();
create function private.close_newsletter() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.webhook_active and not new.webhook_active then update public.site_settings set newsletter_active = false where newsletter_active; end if;
  return null;
end $$;
create trigger close_newsletter after update on public.integrations for each row execute function private.close_newsletter();

-- ── Tarea de cada minuto ───────────────────────────────────────────────────
-- Solo llama al sitio cuando hay algo que actualizar o enviar.
create function private.tick() returns void
language plpgsql security definer set search_path = '' as $$
declare
  changed integer := private.announce();
  config public.integrations;
begin
  update public.integrations set last_run_at = now() returning * into config;
  delete from public.events where created_at < now() - interval '30 days';
  delete from public.subscribers where status = 'pending' and requested_at < now() - interval '30 days';
  delete from cron.job_run_details where end_time < now() - interval '2 days';
  if config.site_url <> '' and (changed > 0 or (config.webhook_active and exists (select 1 from public.events where delivered_at is null and attempts < 8 and next_try_at <= now()))) then
    perform net.http_post(url := config.site_url || '/api/tareas', body := jsonb_build_object('cambios', changed), timeout_milliseconds := 30000,
      headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || config.task_token));
  end if;
end $$;
select cron.schedule('la-nota-cada-minuto', '* * * * *', 'select private.tick()');

-- ── Direcciones ────────────────────────────────────────────────────────────
alter table public.categories drop constraint categories_slug_check;
alter table public.categories add constraint categories_slug_check check (
  slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and slug not in (
    'admin', 'api', 'ultimas', 'buscar', 'vista-previa', 'img', 'boletin', 'quien-es-cami', 'equipo-editorial', 'politica-editorial',
    'politica-de-correcciones', 'contacto', 'pauta', 'privacidad', 'tratamiento-de-datos', 'terminos'));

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
    -- El bloque de la portada sigue a su categoría.
    update public.site_settings set home_blocks = (
      select coalesce(jsonb_agg(case when b ->> 'id' = 'c:' || old.slug then b || jsonb_build_object('id', 'c:' || new.slug) else b end order by n), '[]')
      from jsonb_array_elements(home_blocks) with ordinality as x (b, n))
    where home_blocks <> '[]';
  end if;
  return new;
end $$;

-- ── Permisos ───────────────────────────────────────────────────────────────
alter table public.site_settings enable row level security;
alter table public.ads enable row level security;
alter table public.integrations enable row level security;
alter table public.events enable row level security;
alter table public.post_announcements enable row level security;
alter table public.subscribers enable row level security;
revoke all on public.site_settings, public.ads, public.integrations, public.events, public.post_announcements, public.subscribers from anon, authenticated;
grant all on public.site_settings, public.ads, public.integrations, public.events, public.post_announcements, public.subscribers to service_role;
grant select on public.site_settings, public.ads to anon, authenticated;
grant update (home_blocks, carousel, note_category, newsletter_active) on public.site_settings to authenticated;
grant insert, update, delete on public.ads to authenticated;
grant select (id, type, created_at, attempts, next_try_at, delivered_at, last_error) on public.events to authenticated;
grant select (id, email, status, source, consent_text, requested_at, confirmed_at, unsubscribed_at), delete on public.subscribers to authenticated;

create policy "configuración pública" on public.site_settings for select to anon, authenticated using (true);
create policy "edición cambia la portada" on public.site_settings for update to authenticated
  using ((select private.is_editor())) with check ((select private.is_editor()));
create policy "público ve la pauta vigente" on public.ads for select to anon using (active and now() between starts_at and ends_at);
create policy "administración ve la pauta" on public.ads for select to authenticated using ((select private.my_role()) = 'admin');
create policy "administración crea pauta" on public.ads for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy "administración cambia pauta" on public.ads for update to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "administración elimina pauta" on public.ads for delete to authenticated using ((select private.my_role()) = 'admin');
create policy "administración ve los avisos" on public.events for select to authenticated using ((select private.my_role()) = 'admin');
create policy "administración ve suscripciones" on public.subscribers for select to authenticated using ((select private.my_role()) = 'admin');
create policy "administración elimina suscripciones" on public.subscribers for delete to authenticated using ((select private.my_role()) = 'admin');

revoke execute on function public.set_carousel (uuid[]), public.emit_event (text, jsonb), public.claim_events (integer),
  public.subscribe (text, text, text, text), public.confirm_subscription (uuid), public.unsubscribe (uuid) from public, anon, authenticated;
grant execute on function public.set_carousel (uuid[]) to authenticated;
grant execute on function public.emit_event (text, jsonb), public.claim_events (integer),
  public.subscribe (text, text, text, text), public.confirm_subscription (uuid), public.unsubscribe (uuid) to service_role;
revoke execute on all functions in schema private from public;
