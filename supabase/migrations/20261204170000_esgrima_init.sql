-- ESGRIMA — schéma initial (ESG-0001)
-- Isolation : toutes les tables sont préfixées esg_ et protégées par RLS.
-- Aucune table existante (Hazumi, ADM, Academy) n'est modifiée.
-- Rollback : drop table if exists public.esg_actions, public.esg_chain_links, public.esg_season_events,
--   public.esg_seasons, public.esg_lessons, public.esg_sessions, public.esg_cross_refs,
--   public.esg_reference_techniques, public.esg_techniques, public.esg_members cascade;
--   drop function if exists public.esg_role(), public.esg_is_member(), public.esg_is_staff();

create table public.esg_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','dirigeant','eleve')),
  display_name text,
  created_at timestamptz not null default now()
);

create or replace function public.esg_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.esg_members where user_id = (select auth.uid())
$$;
create or replace function public.esg_is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.esg_members where user_id = (select auth.uid()))
$$;
create or replace function public.esg_is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.esg_members where user_id = (select auth.uid()) and role in ('admin','dirigeant'))
$$;
revoke all on function public.esg_role(), public.esg_is_member(), public.esg_is_staff() from public, anon;
grant execute on function public.esg_role(), public.esg_is_member(), public.esg_is_staff() to authenticated;

create table public.esg_techniques (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  category text,
  technique_type text,
  position_start text,
  position_end text,
  gi text not null default 'both' check (gi in ('gi','nogi','both')),
  description text,
  steps text,
  key_points text,
  original_note text,
  uncertain boolean not null default false,
  uncertainty_note text,
  video_url text,
  tags text[] not null default '{}',
  mastery smallint not null default 0 check (mastery between 0 and 5),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.esg_reference_techniques (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  aliases text[] not null default '{}',
  category text,
  technique_type text,
  position_start text,
  description text,
  source_label text,
  source_url text,
  belt_level text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.esg_cross_refs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  technique_id uuid not null references public.esg_techniques(id) on delete cascade,
  reference_id uuid not null references public.esg_reference_techniques(id) on delete cascade,
  relation text not null default 'identique' check (relation in ('identique','variante','liee')),
  note text,
  created_at timestamptz not null default now(),
  unique (technique_id, reference_id)
);

create table public.esg_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  session_date date not null default current_date,
  duration_min integer check (duration_min is null or duration_min between 0 and 600),
  session_type text not null default 'cours' check (session_type in ('cours','open_mat','competition','prive','preparation')),
  gi text not null default 'gi' check (gi in ('gi','nogi','both')),
  intensity smallint check (intensity is null or intensity between 1 and 5),
  rounds integer check (rounds is null or rounds >= 0),
  notes text,
  technique_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.esg_lessons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  planned_date date,
  status text not null default 'preparation' check (status in ('preparation','pret','donne','annule')),
  audience text,
  objectives text,
  warmup text,
  plan text,
  technique_ids uuid[] not null default '{}',
  debrief text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.esg_seasons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text not null,
  start_date date not null,
  end_date date not null,
  objectives text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table public.esg_season_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  season_id uuid references public.esg_seasons(id) on delete cascade,
  event_date date not null,
  kind text not null check (kind in ('competition','grade','stage','objectif','autre')),
  title text not null,
  status text not null default 'prevu' check (status in ('prevu','fait','annule')),
  result text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.esg_chain_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  from_technique_id uuid not null references public.esg_techniques(id) on delete cascade,
  to_technique_id uuid not null references public.esg_techniques(id) on delete cascade,
  kind text not null default 'enchainement' check (kind in ('enchainement','reaction','contre','sortie')),
  trigger_text text,
  note text,
  created_at timestamptz not null default now(),
  check (from_technique_id <> to_technique_id)
);

create table public.esg_actions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  due_date date,
  done boolean not null default false,
  source text not null default 'manuel',
  created_at timestamptz not null default now()
);

create index on public.esg_techniques(owner_id);
create index on public.esg_cross_refs(technique_id);
create index on public.esg_cross_refs(reference_id);
create index on public.esg_sessions(owner_id, session_date desc);
create index on public.esg_lessons(owner_id, planned_date);
create index on public.esg_season_events(owner_id, event_date);
create index on public.esg_season_events(season_id);
create index on public.esg_seasons(owner_id);
create index on public.esg_chain_links(owner_id);
create index on public.esg_chain_links(from_technique_id);
create index on public.esg_chain_links(to_technique_id);
create index on public.esg_actions(owner_id);
create index on public.esg_reference_techniques(created_by);

alter table public.esg_members enable row level security;
alter table public.esg_techniques enable row level security;
alter table public.esg_reference_techniques enable row level security;
alter table public.esg_cross_refs enable row level security;
alter table public.esg_sessions enable row level security;
alter table public.esg_lessons enable row level security;
alter table public.esg_seasons enable row level security;
alter table public.esg_season_events enable row level security;
alter table public.esg_chain_links enable row level security;
alter table public.esg_actions enable row level security;

create policy esg_members_select on public.esg_members for select to authenticated
  using (user_id = (select auth.uid()) or (select public.esg_is_staff()));
create policy esg_members_staff_insert on public.esg_members for insert to authenticated
  with check ((select public.esg_is_staff()));
create policy esg_members_staff_update on public.esg_members for update to authenticated
  using ((select public.esg_is_staff())) with check ((select public.esg_is_staff()));
create policy esg_members_staff_delete on public.esg_members for delete to authenticated
  using ((select public.esg_is_staff()) and user_id <> (select auth.uid()));

-- Données personnelles : propriétaire membre ; le staff (admin/dirigeant) peut lire pour l'accompagnement pédagogique.
do $$
declare t text;
begin
  foreach t in array array['esg_techniques','esg_cross_refs','esg_sessions','esg_seasons','esg_season_events','esg_chain_links','esg_actions'] loop
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using ((owner_id = (select auth.uid()) and (select public.esg_is_member())) or (select public.esg_is_staff()))', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (owner_id = (select auth.uid()) and (select public.esg_is_member()))', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (owner_id = (select auth.uid()) and (select public.esg_is_member())) with check (owner_id = (select auth.uid()))', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (owner_id = (select auth.uid()) and (select public.esg_is_member()))', t);
  end loop;
end $$;

-- Garde-fous : on ne relie que ses propres techniques.
create policy esg_cross_refs_own_technique on public.esg_cross_refs as restrictive for insert to authenticated
  with check (exists (select 1 from public.esg_techniques t where t.id = technique_id and t.owner_id = (select auth.uid())));
create policy esg_chain_links_own_techniques on public.esg_chain_links as restrictive for insert to authenticated
  with check (
    exists (select 1 from public.esg_techniques t where t.id = from_technique_id and t.owner_id = (select auth.uid()))
    and exists (select 1 from public.esg_techniques t where t.id = to_technique_id and t.owner_id = (select auth.uid()))
  );

-- Référentiel externe : lecture membres, écriture staff.
create policy esg_ref_select on public.esg_reference_techniques for select to authenticated using ((select public.esg_is_member()));
create policy esg_ref_insert on public.esg_reference_techniques for insert to authenticated with check ((select public.esg_is_staff()));
create policy esg_ref_update on public.esg_reference_techniques for update to authenticated using ((select public.esg_is_staff())) with check ((select public.esg_is_staff()));
create policy esg_ref_delete on public.esg_reference_techniques for delete to authenticated using ((select public.esg_is_staff()));

-- Cours : gérés par le staff ; un élève lit les cours prêts ou donnés.
create policy esg_lessons_select on public.esg_lessons for select to authenticated
  using ((select public.esg_is_staff()) or ((select public.esg_is_member()) and status in ('pret','donne')));
create policy esg_lessons_insert on public.esg_lessons for insert to authenticated
  with check ((select public.esg_is_staff()) and owner_id = (select auth.uid()));
create policy esg_lessons_update on public.esg_lessons for update to authenticated
  using ((select public.esg_is_staff())) with check ((select public.esg_is_staff()));
create policy esg_lessons_delete on public.esg_lessons for delete to authenticated
  using ((select public.esg_is_staff()));

revoke all on public.esg_members, public.esg_techniques, public.esg_reference_techniques, public.esg_cross_refs,
  public.esg_sessions, public.esg_lessons, public.esg_seasons, public.esg_season_events, public.esg_chain_links,
  public.esg_actions from anon;
grant select, insert, update, delete on public.esg_members, public.esg_techniques, public.esg_reference_techniques,
  public.esg_cross_refs, public.esg_sessions, public.esg_lessons, public.esg_seasons, public.esg_season_events,
  public.esg_chain_links, public.esg_actions to authenticated;

create or replace function public.esg_touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger esg_techniques_touch before update on public.esg_techniques for each row execute function public.esg_touch_updated_at();
create trigger esg_lessons_touch before update on public.esg_lessons for each row execute function public.esg_touch_updated_at();

insert into public.esg_members (user_id, role, display_name)
select id, case email
    when 'nguyen.valery1@gmail.com' then 'admin'
    when 'contact@everboarding.fr' then 'dirigeant'
    when 'valery.nguyen@yahoo.fr' then 'eleve' end,
  case email
    when 'nguyen.valery1@gmail.com' then 'Admin'
    when 'contact@everboarding.fr' then 'Dirigeant'
    when 'valery.nguyen@yahoo.fr' then 'Élève' end
from auth.users
where email in ('nguyen.valery1@gmail.com','contact@everboarding.fr','valery.nguyen@yahoo.fr')
on conflict (user_id) do nothing;
