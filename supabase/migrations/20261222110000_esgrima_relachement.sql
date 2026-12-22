-- ESG — 9e axe du radar : Relâchement, note facultative de 1 à 5 par séance. Migration additive : les séances existantes restent valides (null).
-- Rollback : alter table public.esg_sessions drop constraint esg_sessions_relaxation_ck, drop column relaxation;
alter table public.esg_sessions add column relaxation smallint;
alter table public.esg_sessions add constraint esg_sessions_relaxation_ck check (relaxation is null or relaxation between 1 and 5);
