-- ESGRIMA Sprint 1.1 — ESG-017 à ESG-020 : référentiel commun Culture JJB / Presentes, cadeaux personnels.
-- Additif. Aucune table existante modifiée.
-- Rollback : drop function if exists public.esg_grant_gift(text); drop table if exists public.esg_gift_events, public.esg_gift_catalog cascade;

create table public.esg_gift_catalog (
  id uuid primary key default gen_random_uuid(),
  external_key text not null unique check (external_key ~ '^[a-z0-9][a-z0-9-]{1,79}$'),
  category text not null check (category in ('anecdote','definition','vocabulaire','histoire','culture','arbitrage','explication','concept','livre','video','champion','ressource','exceptionnel')),
  title text not null check (length(trim(title)) > 0),
  teaser text,
  body text not null check (length(trim(body)) > 0),
  media_url text check (media_url is null or media_url ~ '^https?://'),
  source_label text,
  source_url text check (source_url is null or source_url ~ '^https?://'),
  tags text[] not null default '{}',
  families text[] not null default '{}',
  status text not null default 'brouillon' check (status in ('brouillon','valide')),
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.esg_gift_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_key text not null check (event_key ~ '^(experience|resource|video_rating|capsule):[0-9a-f-]{36}$'),
  gift_id uuid references public.esg_gift_catalog(id) on delete set null,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  unique (owner_id, event_key)
);
create index on public.esg_gift_events(owner_id, created_at desc);
create index on public.esg_gift_events(gift_id);

alter table public.esg_gift_catalog enable row level security;
alter table public.esg_gift_events enable row level security;

create policy esg_gift_catalog_select on public.esg_gift_catalog for select to authenticated
  using ((status = 'valide' and (select public.esg_is_member())) or (select public.esg_is_staff()));
create policy esg_gift_catalog_insert on public.esg_gift_catalog for insert to authenticated with check ((select public.esg_is_staff()));
create policy esg_gift_catalog_update on public.esg_gift_catalog for update to authenticated using ((select public.esg_is_staff())) with check ((select public.esg_is_staff()));
create policy esg_gift_catalog_delete on public.esg_gift_catalog for delete to authenticated using ((select public.esg_is_staff()));

-- Les cadeaux ne s'obtiennent que via esg_grant_gift ; l'utilisateur lit les siens et marque l'ouverture.
create policy esg_gift_events_select on public.esg_gift_events for select to authenticated using (owner_id = (select auth.uid()) and (select public.esg_is_member()));
create policy esg_gift_events_update on public.esg_gift_events for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

revoke all on public.esg_gift_catalog, public.esg_gift_events from anon;
grant select, insert, update, delete on public.esg_gift_catalog to authenticated;
grant select on public.esg_gift_events to authenticated;
grant update (opened_at) on public.esg_gift_events to authenticated;

create or replace function public.esg_grant_gift(p_event_key text)
returns table (event_id uuid, gift_id uuid, created boolean)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_kind text := split_part(p_event_key, ':', 1);
  v_ref uuid;
  v_family text;
  v_gift uuid;
  v_event uuid;
begin
  if v_uid is null or not public.esg_is_member() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_event_key !~ '^(experience|resource|video_rating|capsule):[0-9a-f-]{36}$' then raise exception 'invalid event' using errcode = '22023'; end if;
  v_ref := split_part(p_event_key, ':', 2)::uuid;

  -- La contribution doit exister et appartenir à l'utilisateur.
  if v_kind = 'experience' then
    select t.category into v_family from public.esg_experiences e join public.esg_techniques t on t.id = e.technique_id where e.id = v_ref and e.owner_id = v_uid;
    if not found then raise exception 'unknown contribution' using errcode = 'P0002'; end if;
  elsif v_kind = 'capsule' then
    select t.category into v_family from public.esg_techniques t where t.id = v_ref and t.owner_id = v_uid;
    if not found then raise exception 'unknown contribution' using errcode = 'P0002'; end if;
  elsif v_kind in ('resource','video_rating') then
    perform 1 from public.esg_resources r where r.id = v_ref and r.owner_id = v_uid and (v_kind = 'resource' or r.rating is not null);
    if not found then raise exception 'unknown contribution' using errcode = 'P0002'; end if;
    select t.category into v_family from public.esg_resource_links l join public.esg_techniques t on t.id = l.technique_id where l.resource_id = v_ref limit 1;
  end if;

  -- Requête répétée : on renvoie le cadeau déjà attribué.
  select ge.id, ge.gift_id into v_event, v_gift from public.esg_gift_events ge where ge.owner_id = v_uid and ge.event_key = p_event_key;
  if found then return query select v_event, v_gift, false; return; end if;

  -- 1) jamais reçu, en privilégiant la famille de la technique puis une catégorie différente des 2 derniers cadeaux.
  select c.id into v_gift
  from public.esg_gift_catalog c
  where c.status = 'valide'
    and not exists (select 1 from public.esg_gift_events ge where ge.owner_id = v_uid and ge.gift_id = c.id)
  order by
    (v_family is not null and v_family = any(c.families)) desc,
    (c.category not in (select c2.category from public.esg_gift_events ge2 join public.esg_gift_catalog c2 on c2.id = ge2.gift_id
                        where ge2.owner_id = v_uid order by ge2.created_at desc limit 2)) desc,
    random()
  limit 1;

  -- 2) référentiel épuisé : le cadeau reçu il y a le plus longtemps, hors 10 derniers (règle soumise au DT).
  if v_gift is null then
    select c.id into v_gift
    from public.esg_gift_catalog c
    join lateral (select max(ge.created_at) as last_at from public.esg_gift_events ge where ge.owner_id = v_uid and ge.gift_id = c.id) h on true
    where c.status = 'valide'
      and c.id not in (select ge3.gift_id from public.esg_gift_events ge3 where ge3.owner_id = v_uid and ge3.gift_id is not null order by ge3.created_at desc limit 10)
    order by h.last_at asc nulls first, random()
    limit 1;
  end if;
  -- 3) petit référentiel : le moins récemment reçu, sans exclusion.
  if v_gift is null then
    select c.id into v_gift
    from public.esg_gift_catalog c
    join lateral (select max(ge.created_at) as last_at from public.esg_gift_events ge where ge.owner_id = v_uid and ge.gift_id = c.id) h on true
    where c.status = 'valide'
    order by h.last_at asc nulls first, random()
    limit 1;
  end if;

  insert into public.esg_gift_events (owner_id, event_key, gift_id) values (v_uid, p_event_key, v_gift)
  on conflict (owner_id, event_key) do nothing
  returning id into v_event;
  if v_event is null then
    select ge.id, ge.gift_id into v_event, v_gift from public.esg_gift_events ge where ge.owner_id = v_uid and ge.event_key = p_event_key;
    return query select v_event, v_gift, false; return;
  end if;
  return query select v_event, v_gift, true;
end $$;
revoke all on function public.esg_grant_gift(text) from public, anon;
grant execute on function public.esg_grant_gift(text) to authenticated;
