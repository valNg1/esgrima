-- ESGRIMA — ARB-01 (arbitrage DT du 07/12/2026) : trois notes indépendantes par expérience.
-- Additive et réversible. La colonne `rating` (ancienne note générique) est conservée telle quelle,
-- sans nouvelle signification. Les politiques RLS existantes (propriétaire + comptes liés) s'appliquent.
--
-- ROLLBACK :
--   alter table public.esg_experiences drop column if exists efficacy, drop column if exists difficulty, drop column if exists preference;

alter table public.esg_experiences
  add column if not exists efficacy smallint check (efficacy between 1 and 5),
  add column if not exists difficulty smallint check (difficulty between 1 and 5),
  add column if not exists preference smallint check (preference between 1 and 5);

comment on column public.esg_experiences.efficacy is 'Efficacité ressentie (1-5). Acquisition technique si >= 4 (ARB-01).';
comment on column public.esg_experiences.difficulty is 'Difficulté ressentie (1-5).';
comment on column public.esg_experiences.preference is 'Préférence (1-5). Mon jeu si >= 4.';
comment on column public.esg_experiences.rating is 'Ancienne note générique, conservée sans être assimilée à efficacité ou préférence.';
