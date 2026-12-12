-- ESG-0103 — MVP : onboarding, authentification et persistance des données.
-- Rollback (aucune donnée métier touchée) :
--   drop function if exists public.esg_signup_mode(), public.esg_claim_membership(text),
--     public.esg_delete_my_account(), public.esg_create_invite(text, integer, integer);
--   drop table if exists public.esg_invite_codes, public.esg_settings;
-- Principes :
--   * l'auth Supabase est PARTAGÉE avec Hazumi et l'ADM : aucun trigger sur auth.users ;
--   * l'accès ESGRIMA = une ligne esg_members, créée uniquement par esg_claim_membership (e-mail confirmé + code bêta) ;
--   * rôle attribué : toujours « eleve » ; jamais choisi par le client ;
--   * le partage des deux comptes de démonstration (esg_practitioner_links) reste inchangé ;
--   * suppression : données ESGRIMA du compte ; le compte d'authentification n'est supprimé que s'il a été créé par ESGRIMA.

create table if not exists public.esg_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.esg_settings enable row level security;
revoke all on public.esg_settings from public, anon, authenticated;
insert into public.esg_settings (key, value) values ('beta_private', 'true'::jsonb) on conflict (key) do nothing;

create table if not exists public.esg_invite_codes (
  code text primary key check (code = upper(code) and length(code) >= 8),
  label text,
  max_uses integer not null default 1 check (max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.esg_invite_codes enable row level security;
revoke all on public.esg_invite_codes from public, anon, authenticated;
grant select on public.esg_invite_codes to authenticated;
create policy esg_invite_codes_staff_select on public.esg_invite_codes for select to authenticated
  using ((select public.esg_is_staff()));

create or replace function public.esg_signup_mode()
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('invite_required', coalesce((select (value)::boolean from public.esg_settings where key = 'beta_private'), true))
$$;
revoke all on function public.esg_signup_mode() from public;
grant execute on function public.esg_signup_mode() to anon, authenticated;

create or replace function public.esg_claim_membership(p_code text default null)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  u auth.users%rowtype;
  existing text;
  beta boolean;
  inv public.esg_invite_codes%rowtype;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into u from auth.users where id = uid;
  if u.id is null or u.email_confirmed_at is null then raise exception 'email_not_confirmed'; end if;
  select role into existing from public.esg_members where user_id = uid;
  if existing is not null then return existing; end if;
  select coalesce((select (value)::boolean from public.esg_settings where key = 'beta_private'), true) into beta;
  if beta then
    select * into inv from public.esg_invite_codes where code = upper(btrim(coalesce(p_code, ''))) for update;
    if inv.code is null or not inv.active or (inv.expires_at is not null and inv.expires_at < now()) or inv.used_count >= inv.max_uses then
      raise exception 'invalid_invite';
    end if;
    update public.esg_invite_codes set used_count = used_count + 1 where code = inv.code;
  end if;
  insert into public.esg_members (user_id, role, display_name)
  values (uid, 'eleve', coalesce(nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''), split_part(u.email, '@', 1)));
  insert into public.esg_practitioner_profiles (practitioner_id) values (uid) on conflict do nothing;
  return 'eleve';
end $$;
revoke all on function public.esg_claim_membership(text) from public, anon;
grant execute on function public.esg_claim_membership(text) to authenticated;

create or replace function public.esg_create_invite(p_label text default null, p_max_uses integer default 1, p_days integer default 30)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  if not public.esg_is_staff() then raise exception 'forbidden'; end if;
  c := upper(substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 16));
  insert into public.esg_invite_codes (code, label, max_uses, expires_at, created_by)
  values (c, p_label, greatest(p_max_uses, 1), now() + make_interval(days => greatest(p_days, 1)), auth.uid());
  return c;
end $$;
revoke all on function public.esg_create_invite(text, integer, integer) from public, anon;
grant execute on function public.esg_create_invite(text, integer, integer) to authenticated;

create or replace function public.esg_delete_my_account()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  r text;
  created_here boolean;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select role into r from public.esg_members where user_id = uid;
  if r is null then raise exception 'not_member'; end if;
  if r in ('admin', 'dirigeant') then raise exception 'staff_account'; end if;
  if exists (select 1 from public.esg_practitioner_links where user_id = uid or practitioner_id = uid) then raise exception 'linked_account'; end if;

  delete from public.esg_experiences where owner_id = uid;
  delete from public.esg_resource_links where owner_id = uid;
  delete from public.esg_chain_links where owner_id = uid;
  delete from public.esg_cross_refs where owner_id = uid;
  delete from public.esg_technique_assessments where user_id = uid;
  delete from public.esg_actions where owner_id = uid;
  delete from public.esg_followed_channels where owner_id = uid;
  delete from public.esg_followed_videos where owner_id = uid;
  delete from public.esg_gift_events where owner_id = uid;
  delete from public.esg_gift_marks where owner_id = uid;
  delete from public.esg_progress_snapshots where owner_id = uid;
  delete from public.esg_season_events where owner_id = uid;
  delete from public.esg_seasons where owner_id = uid;
  delete from public.esg_weekly_volume where owner_id = uid;
  delete from public.esg_sessions where owner_id = uid;
  delete from public.esg_resources where owner_id = uid;
  delete from public.esg_techniques where owner_id = uid;
  delete from public.esg_practitioner_profiles where practitioner_id = uid;
  delete from public.esg_members where user_id = uid;

  select coalesce((raw_user_meta_data ->> 'app') = 'esgrima', false) into created_here from auth.users where id = uid;
  if created_here then delete from auth.users where id = uid; end if;
  return jsonb_build_object('data_deleted', true, 'auth_deleted', coalesce(created_here, false));
end $$;
revoke all on function public.esg_delete_my_account() from public, anon;
grant execute on function public.esg_delete_my_account() to authenticated;
