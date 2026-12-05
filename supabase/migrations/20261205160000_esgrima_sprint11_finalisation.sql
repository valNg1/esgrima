-- ESGRIMA Sprint 1.1 — finalisation (DEC-008 à DEC-014). Additif, compatible avec la version en production
-- (les colonnes/tables ajoutées sont ignorées par le front actuellement en production).
-- Rollback :
--   drop function if exists public.esg_grant_gift(text, boolean);
--   drop table if exists public.esg_gift_marks;
--   alter table public.esg_sessions drop column if exists rating, drop column if exists rating_comment, drop column if exists rated_at;
--   puis ré-appliquer 20261205140000 (policy catalogue, contrainte event_key, esg_grant_gift(text)).

-- DEC-011 : évaluation globale de la séance
alter table public.esg_sessions
  add column if not exists rating smallint check (rating is null or rating between 1 and 5),
  add column if not exists rating_comment text check (rating_comment is null or length(rating_comment) <= 2000),
  add column if not exists rated_at timestamptz;

-- DEC-008 / DEC-009 : favoris et consultations Culture JJB, propres à chaque utilisateur
create table if not exists public.esg_gift_marks (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  gift_id uuid not null references public.esg_gift_catalog(id) on delete cascade,
  favorite boolean not null default false,
  viewed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (owner_id, gift_id)
);
alter table public.esg_gift_marks enable row level security;
create policy esg_gift_marks_select on public.esg_gift_marks for select to authenticated using (owner_id = (select auth.uid()) and (select public.esg_is_member()));
create policy esg_gift_marks_insert on public.esg_gift_marks for insert to authenticated with check (owner_id = (select auth.uid()) and (select public.esg_is_member()));
create policy esg_gift_marks_update on public.esg_gift_marks for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.esg_gift_marks from anon;
grant select, insert, update on public.esg_gift_marks to authenticated;

-- DEC-014 : contenus de test invisibles pour les non-staff
drop policy if exists esg_gift_catalog_select on public.esg_gift_catalog;
create policy esg_gift_catalog_select on public.esg_gift_catalog for select to authenticated
  using ((status = 'valide' and not is_test and (select public.esg_is_member())) or (select public.esg_is_staff()));

-- DEC-013 : horodatage précis pour l'ordre des derniers cadeaux reçus
alter table public.esg_gift_events alter column created_at set default clock_timestamp();

-- DEC-010 / DEC-011 : nouveaux types de contribution
alter table public.esg_gift_events drop constraint if exists esg_gift_events_event_key_check;
alter table public.esg_gift_events add constraint esg_gift_events_event_key_check
  check (event_key ~ '^(experience|resource|video_rating|capsule|session_rating|import):[0-9a-f-]{36}$');

drop function if exists public.esg_grant_gift(text);
create or replace function public.esg_grant_gift(p_event_key text, p_include_test boolean default false)
returns table (event_id uuid, gift_id uuid, created boolean)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_kind text := split_part(p_event_key, ':', 1);
  v_test boolean;
  v_ref uuid;
  v_family text;
  v_gift uuid;
  v_event uuid;
  v_recent_cats text[];
  v_recent_gifts uuid[];
begin
  if v_uid is null or not public.esg_is_member() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_event_key !~ '^(experience|resource|video_rating|capsule|session_rating|import):[0-9a-f-]{36}$' then raise exception 'invalid event' using errcode = '22023'; end if;
  v_ref := split_part(p_event_key, ':', 2)::uuid;
  v_test := coalesce(p_include_test, false) and public.esg_is_staff();

  -- La contribution doit exister et appartenir à l'utilisateur.
  if v_kind = 'experience' then
    select t.category into v_family from public.esg_experiences e join public.esg_techniques t on t.id = e.technique_id where e.id = v_ref and e.owner_id = v_uid;
  elsif v_kind in ('capsule','import') then
    select t.category into v_family from public.esg_techniques t where t.id = v_ref and t.owner_id = v_uid;
  elsif v_kind = 'session_rating' then
    perform 1 from public.esg_sessions s where s.id = v_ref and s.owner_id = v_uid and s.rating is not null;
  else
    perform 1 from public.esg_resources r where r.id = v_ref and r.owner_id = v_uid and (v_kind = 'resource' or r.rating is not null);
    if found then
      select t.category into v_family from public.esg_resource_links l join public.esg_techniques t on t.id = l.technique_id where l.resource_id = v_ref limit 1;
      perform 1;
    end if;
  end if;
  if not found then raise exception 'unknown contribution' using errcode = 'P0002'; end if;

  -- Répétition technique : même cadeau, pas de doublon.
  select ge.id, ge.gift_id into v_event, v_gift from public.esg_gift_events ge where ge.owner_id = v_uid and ge.event_key = p_event_key;
  if found then return query select v_event, v_gift, false; return; end if;

  select coalesce(array_agg(x.category), '{}') into v_recent_cats from (
    select c2.category from public.esg_gift_events ge2 join public.esg_gift_catalog c2 on c2.id = ge2.gift_id
    where ge2.owner_id = v_uid order by ge2.created_at desc limit 2) x;
  select coalesce(array_agg(x.gift_id), '{}') into v_recent_gifts from (
    select ge3.gift_id from public.esg_gift_events ge3 where ge3.owner_id = v_uid and ge3.gift_id is not null order by ge3.created_at desc limit 10) x;

  -- 1) Jamais reçu : d'abord ce qui n'a pas été consulté dans Culture JJB (DEC-009), puis la famille, puis une catégorie variée.
  select c.id into v_gift
  from public.esg_gift_catalog c
  where c.status = 'valide' and (v_test or not c.is_test)
    and not exists (select 1 from public.esg_gift_events ge where ge.owner_id = v_uid and ge.gift_id = c.id)
  order by
    exists (select 1 from public.esg_gift_marks m where m.owner_id = v_uid and m.gift_id = c.id and m.viewed_at is not null) asc,
    (v_family is not null and v_family = any(c.families)) desc,
    (c.category <> all(v_recent_cats)) desc,
    random()
  limit 1;

  -- 2) Référentiel épuisé (DEC-013) : catégorie variée, reçu le plus anciennement, hors 10 derniers.
  if v_gift is null then
    select c.id into v_gift
    from public.esg_gift_catalog c
    join lateral (select max(ge.created_at) as last_at from public.esg_gift_events ge where ge.owner_id = v_uid and ge.gift_id = c.id) h on true
    where c.status = 'valide' and (v_test or not c.is_test) and c.id <> all(v_recent_gifts)
    order by (c.category <> all(v_recent_cats)) desc, h.last_at asc nulls first, random()
    limit 1;
  end if;

  -- 3) Petit référentiel : jamais de suspension.
  if v_gift is null then
    select c.id into v_gift
    from public.esg_gift_catalog c
    join lateral (select max(ge.created_at) as last_at from public.esg_gift_events ge where ge.owner_id = v_uid and ge.gift_id = c.id) h on true
    where c.status = 'valide' and (v_test or not c.is_test)
    order by (c.category <> all(v_recent_cats)) desc, h.last_at asc nulls first, random()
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
revoke all on function public.esg_grant_gift(text, boolean) from public, anon;
grant execute on function public.esg_grant_gift(text, boolean) to authenticated;
