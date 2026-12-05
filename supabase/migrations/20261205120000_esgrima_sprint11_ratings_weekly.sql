-- ESGRIMA Sprint 1.1 (ESG-012, ESG-013, ESG-016) — additif, compatible avec la version en production.
-- Rollback :
--   alter table public.esg_experiences drop column rating;
--   alter table public.esg_resources drop column rating, drop column rating_comment, drop column rated_at;
--   drop table public.esg_weekly_volume;
alter table public.esg_experiences add column rating smallint check (rating is null or rating between 1 and 5);
alter table public.esg_resources
  add column rating smallint check (rating is null or rating between 1 and 5),
  add column rating_comment text check (rating_comment is null or length(rating_comment) <= 2000),
  add column rated_at timestamptz;

create table public.esg_weekly_volume (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  hours numeric(4,1) not null check (hours between 0 and 60),
  updated_at timestamptz not null default now(),
  primary key (owner_id, week_start)
);
alter table public.esg_weekly_volume enable row level security;
create policy esg_weekly_volume_select on public.esg_weekly_volume for select to authenticated using (owner_id = (select auth.uid()) and (select public.esg_is_member()));
create policy esg_weekly_volume_insert on public.esg_weekly_volume for insert to authenticated with check (owner_id = (select auth.uid()) and (select public.esg_is_member()));
create policy esg_weekly_volume_update on public.esg_weekly_volume for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy esg_weekly_volume_delete on public.esg_weekly_volume for delete to authenticated using (owner_id = (select auth.uid()));
revoke all on public.esg_weekly_volume from anon;
grant select, insert, update, delete on public.esg_weekly_volume to authenticated;
