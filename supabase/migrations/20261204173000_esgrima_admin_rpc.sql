-- ESGRIMA — administration des membres (ESG-0001)
-- Rollback : drop function if exists public.esg_list_members(), public.esg_upsert_member(text, text, text);

create or replace function public.esg_list_members()
returns table (user_id uuid, email text, role text, display_name text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.esg_is_staff() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select m.user_id, u.email::text, m.role, m.display_name, m.created_at
    from public.esg_members m join auth.users u on u.id = m.user_id
    order by m.created_at;
end $$;

create or replace function public.esg_upsert_member(p_email text, p_role text, p_display_name text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.esg_is_staff() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_role not in ('admin','dirigeant','eleve') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'unknown account: the user must have an Everboarding account first' using errcode = 'P0002';
  end if;
  insert into public.esg_members (user_id, role, display_name)
  values (v_id, p_role, nullif(trim(coalesce(p_display_name, '')), ''))
  on conflict (user_id) do update set role = excluded.role,
    display_name = coalesce(excluded.display_name, public.esg_members.display_name);
  return v_id;
end $$;

revoke all on function public.esg_list_members(), public.esg_upsert_member(text, text, text) from public, anon;
grant execute on function public.esg_list_members(), public.esg_upsert_member(text, text, text) to authenticated;
