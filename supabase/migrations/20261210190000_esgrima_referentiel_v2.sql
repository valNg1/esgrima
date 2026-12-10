-- ESG-0062 / ESG-0063 — Référentiel technique V2 : import Base JJB idempotent et classification.
-- Évolution additive de esg_reference_techniques. Aucune table personnelle touchée (esg_techniques, esg_technique_assessments, esg_cross_refs).
--
-- ROLLBACK (supprime les fiches importées, conserve les 13 fiches historiques et leurs correspondances) :
--   drop function if exists public.esg_import_reference(jsonb);
--   drop table if exists public.esg_reference_reviews;
--   delete from public.esg_reference_techniques where canonical_key is not null and source_family is not null
--     and id not in ('bb1fedb4-b3e1-4a40-aeba-ac381feb0fa2','5df5bf57-218a-4082-b116-dc1acd777d05','5a1bd4d0-5b7b-422a-b1e8-edcf4d9404a8',
--       'eb797731-45bc-4801-bd27-40a57ad6b916','30f8d8d7-8702-449a-9317-b6de728b785a','6261397f-7c2a-4fc0-977a-575ac832db17',
--       '7e62e9b6-ecb2-47e7-892e-3440789ec702','fdd35a90-cc67-4cd3-b720-5d2c2f76d0e8','e5ddf313-1356-4d36-9603-9a37f11bf908',
--       '45321cca-c12e-40f0-bea0-926a4308a72e','2330e156-f786-4ba9-9e0a-7b77a848ffbc','f8dd2abf-ba8a-45d4-a822-cebf2c1552f0',
--       'b4199da6-ac3a-49c2-8ea6-cbf551ea9042');
--   (vérifier avant : select count(*) from public.esg_cross_refs c join public.esg_reference_techniques r on r.id = c.reference_id where r.source_family is not null;)
--   alter table public.esg_reference_techniques
--     drop column if exists canonical_key, drop column if exists kind, drop column if exists family, drop column if exists family_status,
--     drop column if exists position_end, drop column if exists gi, drop column if exists fundamental, drop column if exists pedagogical_step,
--     drop column if exists source_family, drop column if exists imported_at;
--   alter table public.esg_reference_techniques drop constraint if exists esg_reference_techniques_belt_level_check;
--   update public.esg_reference_techniques set source_url = null, aliases = array_remove(aliases, 'Le balayage old school')
--     where id = 'e5ddf313-1356-4d36-9603-9a37f11bf908';

alter table public.esg_reference_techniques
  add column if not exists canonical_key text,
  add column if not exists kind text not null default 'technique' check (kind in ('technique','principe')),
  add column if not exists family text check (family is null or family in ('Combat debout','Gardes','Passages de garde','Renversements',
    'Contrôles et immobilisations','Prises du dos','Évasions et défenses','Soumissions')),
  add column if not exists family_status text check (family_status is null or family_status in ('source','a_valider')),
  add column if not exists position_end text,
  add column if not exists gi text check (gi is null or gi in ('gi','nogi','both')),
  add column if not exists fundamental boolean,
  add column if not exists pedagogical_step smallint check (pedagogical_step is null or pedagogical_step between 1 and 5),
  add column if not exists source_family text,
  add column if not exists imported_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'esg_reference_techniques_belt_level_check') then
    alter table public.esg_reference_techniques add constraint esg_reference_techniques_belt_level_check
      check (belt_level is null or belt_level in ('blanche','bleue','violette','marron','noire'));
  end if;
end $$;

create unique index if not exists esg_reference_techniques_canonical_key_idx on public.esg_reference_techniques (canonical_key) where canonical_key is not null;
create unique index if not exists esg_reference_techniques_source_url_idx on public.esg_reference_techniques (source_url) where source_url is not null;

create table if not exists public.esg_reference_reviews (
  id uuid primary key default gen_random_uuid(),
  canonical_key text not null unique,
  reference_id uuid references public.esg_reference_techniques(id) on delete cascade,
  candidate_ids uuid[] not null,
  reason text not null,
  status text not null default 'a_arbitrer' check (status in ('a_arbitrer','meme_technique','distinctes')),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.esg_reference_reviews enable row level security;
create policy esg_ref_reviews_select on public.esg_reference_reviews for select to authenticated using ((select public.esg_is_staff()));
create policy esg_ref_reviews_update on public.esg_reference_reviews for update to authenticated
  using ((select public.esg_is_staff())) with check ((select public.esg_is_staff()));
revoke all on public.esg_reference_reviews from anon, authenticated;
grant select, update (status, resolved_by, resolved_at) on public.esg_reference_reviews to authenticated;

-- Import idempotent : clé canonique stable ; rattachement historique explicite ; nom et description historiques jamais réécrits ;
-- valeurs déjà renseignées jamais écrasées (sauf champs propres à la source : URL, rubrique, étape, type).
create or replace function public.esg_import_reference(p_entries jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  e record; v_id uuid; v_n int;
  inserted int := 0; linked int := 0; updated int := 0; unchanged int := 0; reviews int := 0;
begin
  if not (public.esg_is_staff() or current_setting('request.jwt.claims', true) is null) then
    raise exception 'Import du référentiel réservé au staff';
  end if;
  for e in select * from jsonb_to_recordset(p_entries) as x(canonical_key text, kind text, name text, aliases text[], source_url text,
      source_label text, source_family text, family text, family_status text, belt_level text, pedagogical_step int,
      position_start text, description text, link_reference_id uuid, candidate_ids uuid[], review_reason text)
  loop
    if coalesce(trim(e.canonical_key), '') = '' or coalesce(trim(e.name), '') = '' then continue; end if;
    select id into v_id from public.esg_reference_techniques where canonical_key = e.canonical_key or source_url = e.source_url limit 1;
    if v_id is null and e.link_reference_id is not null then
      update public.esg_reference_techniques set canonical_key = e.canonical_key, source_url = e.source_url,
        source_label = coalesce(source_label, e.source_label), source_family = e.source_family, kind = e.kind,
        family = coalesce(family, e.family), family_status = coalesce(family_status, e.family_status),
        belt_level = coalesce(belt_level, e.belt_level), pedagogical_step = e.pedagogical_step,
        position_start = coalesce(position_start, e.position_start),
        aliases = case when e.name = any(aliases) then aliases else aliases || e.name end, imported_at = now()
      where id = e.link_reference_id and canonical_key is null returning id into v_id;
      if v_id is not null then linked := linked + 1; continue; end if;
    end if;
    if v_id is not null then
      update public.esg_reference_techniques set canonical_key = e.canonical_key, source_url = e.source_url,
        source_family = e.source_family, kind = e.kind, pedagogical_step = e.pedagogical_step,
        family = coalesce(family, e.family), family_status = coalesce(family_status, e.family_status),
        belt_level = coalesce(belt_level, e.belt_level), position_start = coalesce(position_start, e.position_start),
        description = coalesce(description, e.description), imported_at = now()
      where id = v_id and (canonical_key, source_url, source_family, kind, pedagogical_step, family, family_status, belt_level, position_start, description)
        is distinct from (e.canonical_key, e.source_url, e.source_family, e.kind, e.pedagogical_step::smallint, coalesce(family, e.family),
          coalesce(family_status, e.family_status), coalesce(belt_level, e.belt_level), coalesce(position_start, e.position_start), coalesce(description, e.description));
      get diagnostics v_n = row_count;
      if v_n > 0 then updated := updated + 1; else unchanged := unchanged + 1; end if;
    else
      insert into public.esg_reference_techniques (name, aliases, category, canonical_key, kind, family, family_status, belt_level,
        pedagogical_step, position_start, description, source_label, source_url, source_family, imported_at, created_by)
      values (e.name, coalesce(e.aliases, '{}'), e.source_family, e.canonical_key, e.kind, e.family, e.family_status, e.belt_level,
        e.pedagogical_step, e.position_start, e.description, e.source_label, e.source_url, e.source_family, now(), (select auth.uid()))
      returning id into v_id;
      inserted := inserted + 1;
    end if;
    if e.candidate_ids is not null and cardinality(e.candidate_ids) > 0 then
      insert into public.esg_reference_reviews (canonical_key, reference_id, candidate_ids, reason)
      values (e.canonical_key, v_id, e.candidate_ids, coalesce(e.review_reason, 'À arbitrer')) on conflict (canonical_key) do nothing;
      get diagnostics v_n = row_count;
      reviews := reviews + v_n;
    end if;
  end loop;
  return jsonb_build_object('inserted', inserted, 'linked', linked, 'updated', updated, 'unchanged', unchanged, 'new_reviews', reviews,
    'total', (select count(*) from public.esg_reference_techniques),
    'open_reviews', (select count(*) from public.esg_reference_reviews where status = 'a_arbitrer'));
end $$;
revoke all on function public.esg_import_reference(jsonb) from public, anon;
grant execute on function public.esg_import_reference(jsonb) to authenticated;

-- ESG-0063 — Fiches historiques : la catégorie ESGRIMA déjà saisie devient la famille quand elle fait partie des huit familles.
-- Aucune déduction : « Transitions » et les catégories vides restent « famille inconnue ».
-- Rollback : update public.esg_reference_techniques set family = null, family_status = null where source_family is null;
update public.esg_reference_techniques set family = category, family_status = 'source'
where family is null and source_family is null and category in ('Combat debout','Gardes','Passages de garde','Renversements',
  'Contrôles et immobilisations','Prises du dos','Évasions et défenses','Soumissions');
