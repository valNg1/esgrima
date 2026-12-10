-- ESG-0062 / ESG-0063 — Finalisation Sprint 1 sur arbitrages DT du 10/12/2026 (23:17).
-- Familles arbitrées, fondamental/complémentaire pédagogique, positions d'arrivée des soumissions, rapprochements appliqués
-- sans fusion (fiches associées). Additif ; 13 identifiants historiques, données personnelles et évaluations non touchés.
--
-- ROLLBACK :
--   update public.esg_reference_reviews set status = 'a_arbitrer', resolved_at = null where resolved_by is null and status <> 'a_arbitrer';
--   update public.esg_reference_techniques set related_ids = '{}';
--   update public.esg_reference_techniques set fundamental = null, field_sources = field_sources - 'fundamental' where field_sources ? 'fundamental';
--   update public.esg_reference_techniques set position_end = null, field_sources = field_sources - 'position_end' where field_sources->>'position_end' = 'définition : soumission';
--   update public.esg_reference_techniques set family_status = 'a_valider', family = case canonical_key
--     when 'basejjb:techniques/ushiro-ashi-garami' then 'Gardes' when 'basejjb:techniques/saddle' then 'Gardes' when 'basejjb:techniques/leg-knot' then 'Gardes'
--     when 'basejjb:techniques/arm-drag' then 'Prises du dos' else family end where family_status = 'arbitree';
--   alter table public.esg_reference_techniques drop column if exists related_ids;
--   (puis contrainte family_status sans 'arbitree', voir 20261210230000.)

alter table public.esg_reference_techniques drop constraint if exists esg_reference_techniques_family_status_check;
alter table public.esg_reference_techniques add constraint esg_reference_techniques_family_status_check
  check (family_status is null or family_status in ('source','argumentee','arbitree','a_valider'));
alter table public.esg_reference_techniques add column if not exists related_ids uuid[] not null default '{}';

-- 1. Arbitrages DT des 8 familles.
update public.esg_reference_techniques r set family = v.f, family_status = 'arbitree', family_argument = v.a
from (values 
  ('basejjb:techniques/single-leg-x', 'Gardes', 'Rubrique source « Contrôles », fiche « Les jambes emmêlées » : contrôle de jambe qui sert d''entrée aux clés de pied et aux renversements. Gardes, Contrôles et immobilisations ou Soumissions étaient défendables. Arbitrage DT du 10/12/2026 : Gardes.'),
  ('basejjb:techniques/cinquante-cinquante', 'Gardes', 'Rubrique source « Contrôles », fiche « Les jambes emmêlées » : contrôle de jambe qui sert d''entrée aux clés de pied et aux renversements. Gardes, Contrôles et immobilisations ou Soumissions étaient défendables. Arbitrage DT du 10/12/2026 : Gardes.'),
  ('basejjb:techniques/ushiro-ashi-garami', 'Contrôles et immobilisations', 'Rubrique source « Contrôles », fiche « Les jambes emmêlées » : contrôle de jambe qui sert d''entrée aux clés de pied et aux renversements. Gardes, Contrôles et immobilisations ou Soumissions étaient défendables. Arbitrage DT du 10/12/2026 : Contrôles et immobilisations.'),
  ('basejjb:techniques/saddle', 'Contrôles et immobilisations', 'Rubrique source « Contrôles », fiche « Les jambes emmêlées » : contrôle de jambe qui sert d''entrée aux clés de pied et aux renversements. Gardes, Contrôles et immobilisations ou Soumissions étaient défendables. Arbitrage DT du 10/12/2026 : Contrôles et immobilisations.'),
  ('basejjb:techniques/leg-knot', 'Contrôles et immobilisations', 'Rubrique source « Contrôles », fiche « Les jambes emmêlées » : contrôle de jambe qui sert d''entrée aux clés de pied et aux renversements. Gardes, Contrôles et immobilisations ou Soumissions étaient défendables. Arbitrage DT du 10/12/2026 : Contrôles et immobilisations.'),
  ('basejjb:techniques/arm-drag', 'Combat debout', 'Rubrique source « Transitions », fiche classée Debout : le mouvement sert autant à passer dans le dos qu''à amener au sol. Combat debout ou Prises du dos étaient défendables. Arbitrage DT du 10/12/2026 : Combat debout lorsque la position de départ est debout (cas des trois fiches).'),
  ('basejjb:techniques/duck-under', 'Combat debout', 'Rubrique source « Transitions », fiche classée Debout : le mouvement sert autant à passer dans le dos qu''à amener au sol. Combat debout ou Prises du dos étaient défendables. Arbitrage DT du 10/12/2026 : Combat debout lorsque la position de départ est debout (cas des trois fiches).'),
  ('basejjb:techniques/slide-by', 'Combat debout', 'Rubrique source « Transitions », fiche classée Debout : le mouvement sert autant à passer dans le dos qu''à amener au sol. Combat debout ou Prises du dos étaient défendables. Arbitrage DT du 10/12/2026 : Combat debout lorsque la position de départ est debout (cas des trois fiches).')
) as v(k, f, a) where r.canonical_key = v.k;

-- 2. Fondamental / complémentaire : classification pédagogique ESGRIMA (indépendante du grade).
update public.esg_reference_techniques set fundamental = not (replace(canonical_key, 'basejjb:techniques/', '') in ('high-crotch', 'koshi-guruma', 'de-ashi-barai', 'mat-return', 'seoi-nage', 'harai-goshi', 'fireman-carry', 'uchi-mata', 'suplex', 'sortie-montee-fantome', 'sortie-montee-kip', 'balayage-john-wayne', 'balayage-100', 'balayage-ballon', 'balayage-de-la-riva', 'balayage-waiter', 'balayage-tomahawk', 'casser-la-garde-araignee', 'passer-la-garde-araignee', 'casser-le-lasso', 'passer-le-lasso', 'neutraliser-le-crochet-de-la-riva', 'passer-la-de-la-riva', 'passage-shin-pin', 'passage-backstep', 'sortir-de-la-garde-x', 'garde-araignee', 'garde-de-la-riva', 'garde-lasso', 'single-leg-x', 'garde-de-la-riva-inversee', 'garde-x', 'cinquante-cinquante', 'garde-lapel', 'garde-squid', 'ushiro-ashi-garami', 'saddle', 'leg-knot', 'cle-de-poignet', 'bulldog-choke', 'etranglement-nord-sud', 'can-opener', 'schultz-front-headlock', 'von-flue', 'ciseau-de-tete', 'neck-crank', 'cravate-peruvienne', 'mir-lock', 'chaise-electrique', 'triangle-inverse', 'kneebar', 'gogoplata', 'bicep-slicer', 'boston-crab', 'toe-hold', 'calf-slicer', 'heel-hook', 'twister')),
  field_sources = field_sources || '{"fundamental":"classification pédagogique ESGRIMA"}'::jsonb
where canonical_key like 'basejjb:%' and fundamental is null;

-- Fiches historiques ESGRIMA (hors Base JJB) : même classification pédagogique.
update public.esg_reference_techniques set fundamental = name not in ('Clock Choke', 'Dogfight', 'São Paulo Pass'),
  field_sources = field_sources || '{"fundamental":"classification pédagogique ESGRIMA"}'::jsonb
where canonical_key is null and fundamental is null;

-- 3. Positions d'arrivée certaines : une soumission finit le combat (rubrique source Soumissions et fiches historiques de la famille Soumissions).
update public.esg_reference_techniques set position_end = 'Fin du combat (soumission)', field_sources = field_sources || '{"position_end":"définition : soumission"}'::jsonb
where position_end is null and kind = 'technique' and (source_family = 'Soumissions' or (source_family is null and family = 'Soumissions'));

-- 4. Rapprochements : décision DT appliquée (même technique ou distinctes), fiches associées des deux côtés, aucune fusion.
update public.esg_reference_reviews set proposed_status = 'distinctes',
  proposal = '« Esgrima » décrit la demi-garde du dessous avec underhook (une position) ; la fiche source décrit l''action d''obtenir cet underhook. Arbitrage DT du 10/12/2026 : distinctes mais associées (la position et l''action qui y mène).'
where canonical_key = 'basejjb:techniques/demi-garde-sous-crochet';
update public.esg_reference_reviews set status = proposed_status, resolved_at = now(),
  proposal = proposal || ' Appliqué sur arbitrage DT du 10/12/2026 (aucune fusion).'
where status = 'a_arbitrer' and proposed_status is not null;
update public.esg_reference_techniques r set related_ids = (select array(select distinct unnest(r.related_ids || x.ids)))
from (select v.reference_id as id, v.candidate_ids as ids from public.esg_reference_reviews v
      where v.status in ('meme_technique','distinctes') and v.canonical_key <> 'basejjb:principes/sous-crochet' and v.canonical_key <> 'basejjb:techniques/stabiliser-le-controle-lateral'
      union all
      select c, array_agg(v.reference_id) from public.esg_reference_reviews v, unnest(v.candidate_ids) c
      where v.status in ('meme_technique','distinctes') and v.canonical_key <> 'basejjb:principes/sous-crochet' and v.canonical_key <> 'basejjb:techniques/stabiliser-le-controle-lateral'
      group by c) x
where r.id = x.id;
