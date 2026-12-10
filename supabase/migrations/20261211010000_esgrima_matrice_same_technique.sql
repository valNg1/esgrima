-- ESG-0064 / ESG-0066 — Matrice de compétences : les fiches historiques génériques reconnues « même technique » (arbitrage DT
-- du 10/12/2026, sans fusion) renvoient vers leurs variantes Base JJB, pour placer les techniques personnelles reliées
-- à la fiche générique dans les cellules famille × grade. Additif ; aucune donnée personnelle ni évaluation touchée.
--
-- ROLLBACK :
--   alter table public.esg_reference_techniques drop column if exists same_technique_ids;

alter table public.esg_reference_techniques add column if not exists same_technique_ids uuid[] not null default '{}';

update public.esg_reference_techniques r set same_technique_ids = coalesce((
  select array_agg(distinct v.reference_id order by v.reference_id)
  from public.esg_reference_reviews v
  where v.status = 'meme_technique' and v.reference_id is not null and r.id = any(v.candidate_ids)
), '{}');
