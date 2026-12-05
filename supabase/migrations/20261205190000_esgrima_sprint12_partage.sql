-- ESGRIMA Sprint 1.2 — DEC-015 (volume collectif) et DEC-016 (bibliothèque partagée).
-- Additif : nouvelles règles de lecture, élargissement des contrôles d'écriture des élèves aux capsules partagées.
-- Aucune donnée copiée ni modifiée. Données personnelles (expériences, ressources, séances, cadeaux) inchangées.
-- Rollback :
--   drop policy esg_techniques_shared_select on public.esg_techniques;
--   drop policy esg_chain_links_shared_select on public.esg_chain_links;
--   drop policy esg_cross_refs_shared_select on public.esg_cross_refs;
--   drop policy esg_weekly_volume_shared_select on public.esg_weekly_volume;
--   drop policy esg_resources_shared_select on public.esg_resources;
--   drop policy esg_resource_links_shared_select on public.esg_resource_links;
--   drop policy esg_storage_shared_select on storage.objects;
--   alter policy esg_experiences_own / esg_experiences_own_update / esg_resource_links_own : remettre « t.owner_id = auth.uid() » (cf. 20261205090000);
--   drop function public.esg_is_shared_resource(uuid), public.esg_is_shared_link(uuid, uuid), public.esg_is_staff_owner(uuid), public.esg_staff_ids();

create or replace function public.esg_staff_ids() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.user_id), '{}') from public.esg_members m
  where m.role in ('admin','dirigeant') and public.esg_is_member()
$$;
create or replace function public.esg_is_staff_owner(p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.esg_members m where m.user_id = p_owner and m.role in ('admin','dirigeant'))
$$;
-- Fonctions privilégiées : évitent la récursion entre règles de esg_resources et esg_resource_links.
create or replace function public.esg_is_shared_resource(p_resource uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.esg_resources r
    join public.esg_resource_links l on l.resource_id = r.id and l.owner_id = r.owner_id
    join public.esg_techniques t on t.id = l.technique_id
    join public.esg_members mr on mr.user_id = r.owner_id and mr.role in ('admin','dirigeant')
    join public.esg_members mt on mt.user_id = t.owner_id and mt.role in ('admin','dirigeant')
    where r.id = p_resource)
$$;
create or replace function public.esg_is_shared_link(p_owner uuid, p_technique uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.esg_is_staff_owner(p_owner)
     and exists (select 1 from public.esg_techniques t join public.esg_members m on m.user_id = t.owner_id and m.role in ('admin','dirigeant') where t.id = p_technique)
$$;
revoke all on function public.esg_staff_ids(), public.esg_is_staff_owner(uuid), public.esg_is_shared_resource(uuid), public.esg_is_shared_link(uuid, uuid) from public, anon;
grant execute on function public.esg_staff_ids(), public.esg_is_staff_owner(uuid), public.esg_is_shared_resource(uuid), public.esg_is_shared_link(uuid, uuid) to authenticated;

-- DEC-016 : capsules enseignées par l'équipe, lisibles par tous les membres (sans duplication).
create policy esg_techniques_shared_select on public.esg_techniques for select to authenticated
  using ((select public.esg_is_member()) and public.esg_is_staff_owner(owner_id));
create policy esg_chain_links_shared_select on public.esg_chain_links for select to authenticated
  using ((select public.esg_is_member()) and public.esg_is_staff_owner(owner_id));
create policy esg_cross_refs_shared_select on public.esg_cross_refs for select to authenticated
  using ((select public.esg_is_member()) and public.esg_is_staff_owner(owner_id));

-- Contenus pédagogiques de l'équipe rattachés à ses capsules.
create policy esg_resource_links_shared_select on public.esg_resource_links for select to authenticated
  using ((select public.esg_is_member()) and public.esg_is_shared_link(owner_id, technique_id));
create policy esg_resources_shared_select on public.esg_resources for select to authenticated
  using ((select public.esg_is_member()) and public.esg_is_shared_resource(id));
create policy esg_storage_shared_select on storage.objects for select to authenticated
  using (bucket_id = 'esgrima' and (select public.esg_is_member()) and (storage.foldername(name))[1] = any ((select public.esg_staff_ids())::text[]));

-- Chaque élève évalue et enrichit les capsules partagées avec ses propres données.
alter policy esg_experiences_own on public.esg_experiences with check (
  exists (select 1 from public.esg_techniques t where t.id = technique_id and (t.owner_id = (select auth.uid()) or public.esg_is_staff_owner(t.owner_id)))
  and (session_id is null or exists (select 1 from public.esg_sessions s where s.id = session_id and s.owner_id = (select auth.uid())))
);
alter policy esg_experiences_own_update on public.esg_experiences with check (
  exists (select 1 from public.esg_techniques t where t.id = technique_id and (t.owner_id = (select auth.uid()) or public.esg_is_staff_owner(t.owner_id)))
  and (session_id is null or exists (select 1 from public.esg_sessions s where s.id = session_id and s.owner_id = (select auth.uid())))
);
alter policy esg_resource_links_own on public.esg_resource_links with check (
  exists (select 1 from public.esg_resources r where r.id = resource_id and r.owner_id = (select auth.uid()))
  and exists (select 1 from public.esg_techniques t where t.id = technique_id and (t.owner_id = (select auth.uid()) or public.esg_is_staff_owner(t.owner_id)))
);

-- DEC-015 : volume hebdomadaire saisi par l'équipe, lisible par tous les membres.
create policy esg_weekly_volume_shared_select on public.esg_weekly_volume for select to authenticated
  using ((select public.esg_is_member()) and public.esg_is_staff_owner(owner_id));
