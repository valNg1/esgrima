-- ESG-0103 — durcissement demandé par l'arbitrage DT du 12/12/2026 19h19.
--  * inscriptions FERMÉES par défaut (esg_settings.signup_enabled = false) : ouverture = acte explicite du DT/PO ;
--  * bêta privée activée par défaut (beta_private = true), y compris si le réglage est absent ;
--  * suppression de compte (détection par clés étrangères ET par noms de colonnes sans clé : academy_group_members, adm_*) : le compte d'authentification (partagé avec Hazumi et l'ADM) n'est supprimé que si AUCUNE autre
--    donnée ne lui est rattachée hors ESGRIMA ; sinon seules les données ESGRIMA sont supprimées et le compte est préservé.
-- Rollback : réappliquer les définitions de 20261212180000 et 20261212190000, puis
--   drop function if exists public.esg_has_other_app_data(uuid); delete from public.esg_settings where key = 'signup_enabled';
insert into public.esg_settings (key, value) values ('signup_enabled', 'false'::jsonb) on conflict (key) do nothing;

create or replace function public.esg_has_other_app_data(p_uid uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; found boolean;
begin
  for r in
    select n.nspname as sch, c.relname as tbl, a.attname as col
    from pg_constraint k
    join pg_class c on c.oid = k.conrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute a on a.attrelid = k.conrelid and a.attnum = any (k.conkey)
    where k.contype = 'f' and k.confrelid = 'auth.users'::regclass
      and n.nspname not in ('auth', 'storage') and c.relname not like 'esg\_%'
    union
    select c.table_schema, c.table_name, c.column_name
    from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
    where c.table_schema in ('public', 'adm', 'adm_private') and c.table_name not like 'esg\_%' and c.data_type = 'uuid'
      and c.column_name in ('user_id', 'owner_id', 'member_id', 'profile_id', 'created_by', 'author_id', 'auth_user_id')
  loop
    execute format('select exists (select 1 from %I.%I where %I = $1)', r.sch, r.tbl, r.col) into found using p_uid;
    if found then return true; end if;
  end loop;
  if exists (select 1 from storage.objects where owner_id = p_uid::text) then return true; end if;
  return false;
end $$;
revoke all on function public.esg_has_other_app_data(uuid) from public, anon, authenticated;

create or replace function public.esg_signup_mode()
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'enabled', coalesce((select (value)::boolean from public.esg_settings where key = 'signup_enabled'), false),
    'invite_required', coalesce((select (value)::boolean from public.esg_settings where key = 'beta_private'), true))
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
  if not coalesce((select (value)::boolean from public.esg_settings where key = 'signup_enabled'), false) then raise exception 'signup_closed'; end if;
  select coalesce((select (value)::boolean from public.esg_settings where key = 'beta_private'), true) into beta;
  if beta then
    select * into inv from public.esg_invite_codes
      where code = upper(btrim(coalesce(nullif(btrim(p_code), ''), u.raw_user_meta_data ->> 'invite_code', ''))) for update;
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

create or replace function public.esg_delete_my_account()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  r text;
  created_here boolean;
  shared boolean;
  auth_deleted boolean := false;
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
  shared := public.esg_has_other_app_data(uid);
  if coalesce(created_here, false) and not shared then
    delete from auth.users where id = uid;
    auth_deleted := true;
  else
    update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) - 'app' - 'invite_code' where id = uid;
  end if;
  return jsonb_build_object('data_deleted', true, 'auth_deleted', auth_deleted, 'other_app_data_preserved', shared);
end $$;
revoke all on function public.esg_delete_my_account() from public, anon;
grant execute on function public.esg_delete_my_account() to authenticated;
