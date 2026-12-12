-- ESG-0103 — le code d'invitation saisi à l'inscription est conservé dans les métadonnées du compte
-- (user_metadata.invite_code) afin que l'adhésion puisse se finaliser après la confirmation e-mail,
-- depuis n'importe quel navigateur.
-- Rollback : réappliquer la définition de esg_claim_membership de 20261212180000_esgrima_mvp_onboarding.sql.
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
