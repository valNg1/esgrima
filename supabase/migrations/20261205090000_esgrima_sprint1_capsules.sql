-- ESGRIMA Sprint 1 (ESG-MVP-02/03/04) : ressources partagées entre capsules, retours d'expérience, stockage privé.
-- Additif uniquement : aucune table existante modifiée (lecture seule de esg_techniques.resources/video_url pour reprise).
-- Rollback :
--   drop table if exists public.esg_experiences, public.esg_resource_links, public.esg_resources cascade;
--   drop policy if exists esg_storage_select on storage.objects; drop policy if exists esg_storage_insert on storage.objects;
--   drop policy if exists esg_storage_delete on storage.objects; delete from storage.buckets where id = 'esgrima';

create table public.esg_resources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('youtube','link','photo','pdf','note')),
  title text not null default '',
  url text check (url is null or url ~ '^https?://'),
  storage_path text,
  note_text text,
  mime_type text,
  size_bytes integer check (size_bytes is null or size_bytes between 0 and 10485760),
  created_at timestamptz not null default now(),
  check (
    (kind in ('youtube','link') and url is not null) or
    (kind in ('photo','pdf') and storage_path is not null) or
    (kind = 'note' and coalesce(length(trim(note_text)), 0) > 0)
  )
);

create table public.esg_resource_links (
  resource_id uuid not null references public.esg_resources(id) on delete cascade,
  technique_id uuid not null references public.esg_techniques(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (resource_id, technique_id)
);

create table public.esg_experiences (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  technique_id uuid not null references public.esg_techniques(id) on delete cascade,
  session_id uuid references public.esg_sessions(id) on delete set null,
  experienced_on date not null default current_date,
  context text not null check (context in ('cours','drill','randori','competition')),
  feeling text not null check (feeling in ('reussi','partiel','difficulte')),
  comment text check (comment is null or length(comment) <= 5000),
  created_at timestamptz not null default now()
);

create index on public.esg_resources(owner_id, created_at desc);
create index on public.esg_resource_links(technique_id);
create index on public.esg_resource_links(owner_id);
create index on public.esg_experiences(owner_id, experienced_on desc);
create index on public.esg_experiences(technique_id, experienced_on desc);
create index on public.esg_experiences(session_id);

alter table public.esg_resources enable row level security;
alter table public.esg_resource_links enable row level security;
alter table public.esg_experiences enable row level security;

-- Données strictement personnelles : propriétaire membre ESGRIMA uniquement (pas de lecture staff).
do $$
declare t text;
begin
  foreach t in array array['esg_resources','esg_resource_links','esg_experiences'] loop
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (owner_id = (select auth.uid()) and (select public.esg_is_member()))', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (owner_id = (select auth.uid()) and (select public.esg_is_member()))', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (owner_id = (select auth.uid()))', t);
  end loop;
end $$;
create policy esg_resources_update on public.esg_resources for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy esg_experiences_update on public.esg_experiences for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- On ne relie que ses propres objets.
create policy esg_resource_links_own on public.esg_resource_links as restrictive for insert to authenticated with check (
  exists (select 1 from public.esg_resources r where r.id = resource_id and r.owner_id = (select auth.uid()))
  and exists (select 1 from public.esg_techniques t where t.id = technique_id and t.owner_id = (select auth.uid()))
);
create policy esg_experiences_own on public.esg_experiences as restrictive for insert to authenticated with check (
  exists (select 1 from public.esg_techniques t where t.id = technique_id and t.owner_id = (select auth.uid()))
  and (session_id is null or exists (select 1 from public.esg_sessions s where s.id = session_id and s.owner_id = (select auth.uid())))
);
create policy esg_experiences_own_update on public.esg_experiences as restrictive for update to authenticated with check (
  exists (select 1 from public.esg_techniques t where t.id = technique_id and t.owner_id = (select auth.uid()))
  and (session_id is null or exists (select 1 from public.esg_sessions s where s.id = session_id and s.owner_id = (select auth.uid())))
);

revoke all on public.esg_resources, public.esg_resource_links, public.esg_experiences from anon;
grant select, insert, update, delete on public.esg_resources, public.esg_resource_links, public.esg_experiences to authenticated;

-- Stockage privé : chemin <uid>/..., 10 Mo max, photos et PDF uniquement (vidéos : liens).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('esgrima', 'esgrima', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/heif','image/gif','application/pdf'])
on conflict (id) do nothing;

create policy esg_storage_select on storage.objects for select to authenticated
  using (bucket_id = 'esgrima' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.esg_is_member()));
create policy esg_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'esgrima' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.esg_is_member()));
create policy esg_storage_delete on storage.objects for delete to authenticated
  using (bucket_id = 'esgrima' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Reprise des liens déjà saisis dans les capsules (video_url / resources jsonb), sans les supprimer.
do $$
declare t record; r jsonb; rid uuid; u text; k text;
begin
  for t in select id, owner_id, video_url, resources from public.esg_techniques
           where video_url is not null or jsonb_array_length(resources) > 0 loop
    for r in select * from jsonb_array_elements(
      (case when t.video_url is not null then jsonb_build_array(jsonb_build_object('title','Vidéo','url',t.video_url)) else '[]'::jsonb end) || t.resources) loop
      u := r->>'url';
      continue when u is null or u !~ '^https?://';
      k := case when u ~* '(youtube\.com|youtu\.be)' then 'youtube' else 'link' end;
      select id into rid from public.esg_resources where owner_id = t.owner_id and url = u limit 1;
      if rid is null then
        insert into public.esg_resources (owner_id, kind, title, url) values (t.owner_id, k, coalesce(nullif(r->>'title',''), ''), u) returning id into rid;
      end if;
      insert into public.esg_resource_links (resource_id, technique_id, owner_id) values (rid, t.id, t.owner_id) on conflict do nothing;
    end loop;
  end loop;
end $$;
