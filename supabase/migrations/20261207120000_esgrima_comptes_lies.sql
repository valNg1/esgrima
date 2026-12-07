-- ESGRIMA — P0 07/12/2026 : comptes liés d'un même pratiquant (décision PO : « Lier les 2 comptes »).
-- Les comptes d'une même personne lisent et gèrent les mêmes séances et expériences. Aucune copie de données.
--
-- ROLLBACK :
--   alter policy esg_sessions_select on public.esg_sessions using (((owner_id = (select auth.uid())) and (select public.esg_is_member())) or (select public.esg_is_staff()));
--   alter policy esg_sessions_update on public.esg_sessions using ((owner_id = (select auth.uid())) and (select public.esg_is_member())) with check (owner_id = (select auth.uid()));
--   alter policy esg_sessions_delete on public.esg_sessions using ((owner_id = (select auth.uid())) and (select public.esg_is_member()));
--   alter policy esg_experiences_select on public.esg_experiences using ((owner_id = (select auth.uid())) and (select public.esg_is_member()));
--   alter policy esg_experiences_update on public.esg_experiences using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
--   alter policy esg_experiences_own on public.esg_experiences with check ((exists (select 1 from public.esg_techniques t where t.id = esg_experiences.technique_id and (t.owner_id = (select auth.uid()) or public.esg_is_staff_owner(t.owner_id)))) and (session_id is null or exists (select 1 from public.esg_sessions s where s.id = esg_experiences.session_id and s.owner_id = (select auth.uid()))));
--   alter policy esg_experiences_own_update on public.esg_experiences with check ((exists (select 1 from public.esg_techniques t where t.id = esg_experiences.technique_id and (t.owner_id = (select auth.uid()) or public.esg_is_staff_owner(t.owner_id)))) and (session_id is null or exists (select 1 from public.esg_sessions s where s.id = esg_experiences.session_id and s.owner_id = (select auth.uid()))));
--   alter policy esg_experiences_delete on public.esg_experiences using (owner_id = (select auth.uid()));
--   drop function public.esg_linked_ids(); drop table public.esg_practitioner_links;

create table if not exists public.esg_practitioner_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  practitioner_id uuid not null,
  created_at timestamptz not null default now()
);
alter table public.esg_practitioner_links enable row level security;
-- Aucune politique : table lue uniquement par la fonction ci-dessous, gérée par l'administrateur en base.

create or replace function public.esg_linked_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select auth.uid() where auth.uid() is not null
  union
  select l2.user_id from public.esg_practitioner_links l1
  join public.esg_practitioner_links l2 on l2.practitioner_id = l1.practitioner_id
  where l1.user_id = auth.uid()
$$;
revoke all on function public.esg_linked_ids() from public, anon;
grant execute on function public.esg_linked_ids() to authenticated;

alter policy esg_sessions_select on public.esg_sessions using (((owner_id in (select public.esg_linked_ids())) and (select public.esg_is_member())) or (select public.esg_is_staff()));
alter policy esg_sessions_update on public.esg_sessions using ((owner_id in (select public.esg_linked_ids())) and (select public.esg_is_member())) with check (owner_id in (select public.esg_linked_ids()));
alter policy esg_sessions_delete on public.esg_sessions using ((owner_id in (select public.esg_linked_ids())) and (select public.esg_is_member()));
alter policy esg_experiences_select on public.esg_experiences using ((owner_id in (select public.esg_linked_ids())) and (select public.esg_is_member()));
alter policy esg_experiences_update on public.esg_experiences using (owner_id in (select public.esg_linked_ids())) with check (owner_id in (select public.esg_linked_ids()));
alter policy esg_experiences_own on public.esg_experiences with check ((exists (select 1 from public.esg_techniques t where t.id = esg_experiences.technique_id and (t.owner_id = (select auth.uid()) or public.esg_is_staff_owner(t.owner_id)))) and (session_id is null or exists (select 1 from public.esg_sessions s where s.id = esg_experiences.session_id and s.owner_id in (select public.esg_linked_ids()))));
alter policy esg_experiences_own_update on public.esg_experiences with check ((exists (select 1 from public.esg_techniques t where t.id = esg_experiences.technique_id and (t.owner_id = (select auth.uid()) or public.esg_is_staff_owner(t.owner_id)))) and (session_id is null or exists (select 1 from public.esg_sessions s where s.id = esg_experiences.session_id and s.owner_id in (select public.esg_linked_ids()))));
alter policy esg_experiences_delete on public.esg_experiences using (owner_id in (select public.esg_linked_ids()));
