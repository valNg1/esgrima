-- ESG-0062 / ESG-0063 — Clôture Sprint 1 (10/12/2026) : Gi/No-Gi des 165 fiches, positions d'arrivée certaines, familles argumentées,
-- propositions de rapprochement, principes non évaluables. Additif ; tables personnelles non touchées ; scoring inchangé.
--
-- ROLLBACK :
--   alter table public.esg_reference_reviews drop column if exists proposed_status, drop column if exists proposal;
--   update public.esg_reference_techniques set gi = null where field_sources ? 'gi';
--   update public.esg_reference_techniques set position_end = null where field_sources ? 'position_end';
--   update public.esg_reference_techniques set family_status = 'a_valider' where family_status = 'argumentee';
--   alter table public.esg_reference_techniques drop column if exists evaluable, drop column if exists field_sources, drop column if exists family_argument;
--   alter table public.esg_reference_techniques drop constraint if exists esg_reference_techniques_family_status_check;
--   alter table public.esg_reference_techniques add constraint esg_reference_techniques_family_status_check check (family_status is null or family_status in ('source','a_valider'));
--   puis recréer esg_import_reference depuis 20261210190000_esgrima_referentiel_v2.sql.

alter table public.esg_reference_techniques drop constraint if exists esg_reference_techniques_family_status_check;
alter table public.esg_reference_techniques add constraint esg_reference_techniques_family_status_check
  check (family_status is null or family_status in ('source','argumentee','a_valider'));
alter table public.esg_reference_techniques
  add column if not exists family_argument text,
  add column if not exists field_sources jsonb not null default '{}'::jsonb,
  add column if not exists evaluable boolean generated always as (kind = 'technique') stored;
alter table public.esg_reference_reviews
  add column if not exists proposed_status text check (proposed_status is null or proposed_status in ('meme_technique','distinctes')),
  add column if not exists proposal text;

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
      source_label text, source_family text, family text, family_status text, family_argument text, belt_level text, pedagogical_step int,
      position_start text, position_end text, gi text, field_sources jsonb, description text, link_reference_id uuid, candidate_ids uuid[],
      review_reason text, proposed_status text, proposal text)
  loop
    if coalesce(trim(e.canonical_key), '') = '' or coalesce(trim(e.name), '') = '' then continue; end if;
    select id into v_id from public.esg_reference_techniques where canonical_key = e.canonical_key or source_url = e.source_url limit 1;
    if v_id is null and e.link_reference_id is not null then
      update public.esg_reference_techniques set canonical_key = e.canonical_key, source_url = e.source_url,
        source_label = coalesce(source_label, e.source_label), source_family = e.source_family, kind = e.kind,
        family = coalesce(family, e.family), family_status = coalesce(family_status, e.family_status), family_argument = coalesce(family_argument, e.family_argument),
        belt_level = coalesce(belt_level, e.belt_level), pedagogical_step = e.pedagogical_step,
        position_start = coalesce(position_start, e.position_start), position_end = coalesce(position_end, e.position_end), gi = coalesce(gi, e.gi),
        field_sources = coalesce(e.field_sources, '{}'::jsonb) || field_sources,
        aliases = case when e.name = any(aliases) then aliases else aliases || e.name end, imported_at = now()
      where id = e.link_reference_id and canonical_key is null returning id into v_id;
      if v_id is not null then linked := linked + 1; continue; end if;
    end if;
    if v_id is not null then
      update public.esg_reference_techniques set canonical_key = e.canonical_key, source_url = e.source_url,
        source_family = e.source_family, kind = e.kind, pedagogical_step = e.pedagogical_step,
        family = coalesce(family, e.family), family_status = coalesce(family_status, e.family_status), family_argument = coalesce(family_argument, e.family_argument),
        belt_level = coalesce(belt_level, e.belt_level), position_start = coalesce(position_start, e.position_start),
        position_end = coalesce(position_end, e.position_end), gi = coalesce(gi, e.gi), field_sources = coalesce(e.field_sources, '{}'::jsonb) || field_sources,
        description = coalesce(description, e.description), imported_at = now()
      where id = v_id and (canonical_key, source_url, source_family, kind, pedagogical_step, family, family_status, family_argument, belt_level,
          position_start, position_end, gi, field_sources, description)
        is distinct from (e.canonical_key, e.source_url, e.source_family, e.kind, e.pedagogical_step::smallint, coalesce(family, e.family),
          coalesce(family_status, e.family_status), coalesce(family_argument, e.family_argument), coalesce(belt_level, e.belt_level),
          coalesce(position_start, e.position_start), coalesce(position_end, e.position_end), coalesce(gi, e.gi),
          coalesce(e.field_sources, '{}'::jsonb) || field_sources, coalesce(description, e.description));
      get diagnostics v_n = row_count;
      if v_n > 0 then updated := updated + 1; else unchanged := unchanged + 1; end if;
    else
      insert into public.esg_reference_techniques (name, aliases, category, canonical_key, kind, family, family_status, family_argument, belt_level,
        pedagogical_step, position_start, position_end, gi, field_sources, description, source_label, source_url, source_family, imported_at, created_by)
      values (e.name, coalesce(e.aliases, '{}'), e.source_family, e.canonical_key, e.kind, e.family, e.family_status, e.family_argument, e.belt_level,
        e.pedagogical_step, e.position_start, e.position_end, e.gi, coalesce(e.field_sources, '{}'::jsonb), e.description, e.source_label, e.source_url,
        e.source_family, now(), (select auth.uid()))
      returning id into v_id;
      inserted := inserted + 1;
    end if;
    if e.candidate_ids is not null and cardinality(e.candidate_ids) > 0 then
      insert into public.esg_reference_reviews (canonical_key, reference_id, candidate_ids, reason, proposed_status, proposal)
      values (e.canonical_key, v_id, e.candidate_ids, coalesce(e.review_reason, 'À arbitrer'), e.proposed_status, e.proposal) on conflict (canonical_key) do nothing;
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

-- Gi/No-Gi relevé sur les 165 fiches : 10 « Gi » seul, toutes les autres « Gi + No-gi ».
update public.esg_reference_techniques set gi = case when replace(canonical_key, 'basejjb:techniques/', '') in ('casser-la-garde-araignee', 'passer-la-garde-araignee', 'casser-le-lasso', 'passer-le-lasso', 'garde-araignee', 'garde-lasso', 'garde-lapel', 'garde-squid', 'etranglement-croise-garde-fermee', 'etranglement-croise-depuis-la-montee') then 'gi' else 'both' end,
  field_sources = field_sources || '{"gi":"fiche Base JJB"}'::jsonb
where canonical_key like 'basejjb:%' and gi is null;

-- Position d'arrivée imposée par l'intitulé (6 fiches) ; les autres restent inconnues.
update public.esg_reference_techniques r set position_end = v.p, field_sources = r.field_sources || '{"position_end":"intitulé de la technique"}'::jsonb
from (values ('basejjb:techniques/passer-en-montee', 'Montée'), ('basejjb:techniques/placer-genou-sur-le-ventre', 'Genou sur le ventre'), ('basejjb:techniques/prendre-le-dos', 'Contrôle du dos'), ('basejjb:techniques/tirer-la-garde', 'Garde'), ('basejjb:techniques/sortie-montee-vers-la-tortue', 'Tortue'), ('basejjb:techniques/remise-en-garde-depuis-la-tortue', 'Garde')) as v(k, p)
where r.canonical_key = v.k and r.position_end is null;

-- Familles hors rubrique directe : 37 argumentées (statut argumentee ou a_valider).

update public.esg_reference_techniques set family_argument = 'Rubrique source « Fondamentaux » ; fiche classée Debout, travail de saisie ou de déplacement avant l''amenée au sol : Combat debout.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('changement-de-niveau', 'combat-de-mains', 'placer-sa-tete-debout', 'se-deplacer-debout', 'inside-tie', 'overhook', 'collar-tie', 'pas-de-penetration', 'pummeling', 'russian-tie');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Fondamentaux » ; fiche « Le contrôle latéral », contrôle de la tête du dessus : Contrôles et immobilisations.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('crossface');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Contrôles » ; immobilisation tenue du dessus : Contrôles et immobilisations.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('stabiliser-le-controle-lateral', 'tenir-la-montee', 'kesa-gatame', 'nord-sud', 'kuzure-kesa-gatame');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Contrôles » ; position de garde ouverte travaillée du dessous (fiche : La garde ouverte) : Gardes.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('garde-papillon', 'garde-araignee', 'garde-de-la-riva', 'garde-lasso', 'garde-de-la-riva-inversee', 'garde-x', 'garde-lapel', 'garde-squid');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Contrôles » ; contrôle de la tête par l''avant d''un adversaire en appui, du dessus : Contrôles et immobilisations.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('front-headlock');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Contrôles », fiche « Les jambes emmêlées » : contrôle de jambe qui sert d''entrée aux clés de pied et aux renversements. Gardes, Contrôles et immobilisations ou Soumissions sont défendables : arbitrage.'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('single-leg-x', 'cinquante-cinquante', 'ushiro-ashi-garami', 'saddle', 'leg-knot');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Transitions » ; l''action aboutit à une garde (position d''arrivée imposée par l''intitulé) : Gardes.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('tirer-la-garde');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Transitions » ; passage d''une immobilisation à une autre (contrôle latéral vers montée) : Contrôles et immobilisations.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('passer-en-montee');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Transitions » ; aboutit à l''immobilisation genou sur le ventre : Contrôles et immobilisations.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('placer-genou-sur-le-ventre');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Transitions » ; aboutit au contrôle du dos (fiche « Le contrôle du dos ») : Prises du dos.', family_status = 'argumentee'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('prendre-le-dos');

update public.esg_reference_techniques set family_argument = 'Rubrique source « Transitions », fiche classée Debout : le mouvement sert autant à passer dans le dos qu''à amener au sol. Combat debout ou Prises du dos : arbitrage.'
where family_status = 'a_valider' and family_argument is null and replace(canonical_key, 'basejjb:techniques/', '') in ('arm-drag', 'duck-under', 'slide-by');

-- Propositions pour les 10 rapprochements (aucune décision appliquée).
update public.esg_reference_reviews r set proposed_status = v.s, proposal = v.p
from (values 
  ('basejjb:techniques/americaine-controle-lateral', 'meme_technique', 'Même clé d''épaule (rotation externe) ; la fiche source fixe la position d''apprentissage. Proposition : la fiche historique reste la fiche générique, la fiche source en est la déclinaison depuis le contrôle latéral.'),
  ('basejjb:techniques/kimura-garde-fermee', 'meme_technique', 'Même clé d''épaule (figure-quatre, rotation interne) ; la source la décline depuis la garde fermée. Même famille (Soumissions) et même grade (blanche) : aucun effet sur la matrice.'),
  ('basejjb:techniques/kimura-controle-lateral', 'meme_technique', 'Même clé d''épaule (figure-quatre, rotation interne) ; la source la décline depuis le contrôle latéral. Même famille (Soumissions) et même grade (blanche) : aucun effet sur la matrice.'),
  ('basejjb:techniques/cle-de-bras-garde-fermee', 'meme_technique', 'Juji gatame = clé de bras en hyperextension du coude ; la source la décline depuis la garde fermée. Même famille et même grade (blanche).'),
  ('basejjb:techniques/cle-de-bras-depuis-la-montee', 'meme_technique', 'Juji gatame = clé de bras en hyperextension du coude ; la source la décline depuis la montée. Même famille et même grade (blanche).'),
  ('basejjb:techniques/triangle-garde-fermee', 'meme_technique', 'Même étranglement de jambes en triangle ; la source le place en garde fermée. Le triangle inversé reste une fiche distincte.'),
  ('basejjb:techniques/omoplata-garde-fermee', 'meme_technique', 'Même clé d''épaule avec les jambes ; la source la place en garde fermée. Le balayage omoplata reste une fiche distincte (renversement).'),
  ('basejjb:techniques/stabiliser-le-controle-lateral', 'distinctes', '« Side Control » décrit la position ; la fiche source décrit l''action de la stabiliser. Proposition : fiches distinctes, la position reste le point de départ de l''action.'),
  ('basejjb:techniques/demi-garde-sous-crochet', null, '« Esgrima » décrit la demi-garde du dessous avec underhook (une position) ; la fiche source décrit l''action d''obtenir cet underhook, dont le résultat est cette position. Même technique ou position et action distinctes : arbitrage nécessaire.'),
  ('basejjb:principes/sous-crochet', 'distinctes', 'Un principe pédagogique (le sous-crochet en général) n''est pas une position ni une technique évaluable : fiches distinctes.')
) as v(k, s, p) where r.canonical_key = v.k and r.proposal is null;
