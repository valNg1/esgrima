-- ESG-0102 — Road to Black Belt : évolution mensuelle réelle. Un instantané du score par combattant et par mois, enregistré
-- par l'application quand le score est calculé (aucun historique antérieur reconstruit : la base ne conserve pas l'historique
-- des notes). Additif ; aucune donnée existante touchée.
--
-- ROLLBACK :
--   drop table if exists public.esg_progress_snapshots;

create table if not exists public.esg_progress_snapshots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  score numeric(7,4) not null check (score >= 0 and score <= 100),
  stage text not null,
  computed_at timestamptz not null default now(),
  unique (owner_id, month)
);

alter table public.esg_progress_snapshots enable row level security;
create policy esg_progress_snapshots_select on public.esg_progress_snapshots for select
  using (owner_id = (select auth.uid()) and (select esg_is_member()));
create policy esg_progress_snapshots_insert on public.esg_progress_snapshots for insert
  with check (owner_id = (select auth.uid()) and (select esg_is_member()));
create policy esg_progress_snapshots_update on public.esg_progress_snapshots for update
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
grant select, insert, update on public.esg_progress_snapshots to authenticated;
