-- ESG-0096 — persistance du choix d'avatar (morphotype) et réservation de la personnalisation fine.
-- Colonnes ajoutées à esg_practitioner_profiles : la RLS propriétaire existante (esg_is_member() + clé praticien, comptes de démonstration compris)
-- et la suppression de compte (esg_delete_my_account supprime déjà la ligne) s'appliquent sans nouvelle table.
-- Aucune attribution automatique : colonne nulle tant que l'élève n'a pas choisi.
-- Rollback : alter table public.esg_practitioner_profiles drop column if exists avatar_custom, drop column if exists avatar_morphotype;
alter table public.esg_practitioner_profiles
  add column if not exists avatar_morphotype text,
  add column if not exists avatar_custom jsonb not null default '{}'::jsonb;
alter table public.esg_practitioner_profiles drop constraint if exists esg_practitioner_profiles_avatar_morphotype_check;
alter table public.esg_practitioner_profiles add constraint esg_practitioner_profiles_avatar_morphotype_check
  check (avatar_morphotype is null or avatar_morphotype in ('M1','M2','M3','M4','F1','F2','F3'));
alter table public.esg_practitioner_profiles drop constraint if exists esg_practitioner_profiles_avatar_custom_check;
alter table public.esg_practitioner_profiles add constraint esg_practitioner_profiles_avatar_custom_check
  check (jsonb_typeof(avatar_custom) = 'object' and pg_column_size(avatar_custom) < 4096);
