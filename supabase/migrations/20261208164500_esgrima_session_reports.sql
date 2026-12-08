-- Rollback after reverting the app: drop function public.esg_save_session_report(uuid,text,jsonb,integer);
-- Export any live reports before dropping public.esg_session_reports.
create table public.esg_session_reports (
  session_id uuid primary key references public.esg_sessions(id) on delete cascade,
  original_body text not null,
  body text not null,
  events jsonb not null default '[]'::jsonb check (jsonb_typeof(events) = 'array'),
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.esg_session_reports enable row level security;
revoke all on public.esg_session_reports from public, anon, authenticated;
grant select on public.esg_session_reports to authenticated;
create policy esg_session_reports_read on public.esg_session_reports for select to authenticated
using ((select public.esg_is_member()) and exists (
  select 1 from public.esg_sessions s
  where s.id = session_id and s.owner_id in (select public.esg_linked_ids())
));

create function public.esg_save_session_report(
  p_session_id uuid, p_body text, p_events jsonb, p_expected_revision integer
) returns public.esg_session_reports
language plpgsql security definer set search_path = '' as $$
declare
  previous public.esg_session_reports%rowtype;
  saved public.esg_session_reports%rowtype;
  body_text text := coalesce(p_body, '');
begin
  if not public.esg_is_member() then raise exception 'Accès refusé.' using errcode = '42501'; end if;
  perform 1 from public.esg_sessions s
    where s.id = p_session_id and s.owner_id in (select public.esg_linked_ids())
    for update;
  if not found then raise exception 'Séance inaccessible.' using errcode = '42501'; end if;
  if length(body_text) > 16000 or jsonb_typeof(p_events) is distinct from 'array' then
    raise exception 'Compte rendu invalide.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_events) > 50 or (btrim(body_text) = '' and jsonb_array_length(p_events) = 0) then
    raise exception 'Ajoutez un récit ou un fait technique. Maximum : 50 faits.' using errcode = '22023';
  end if;
  select * into previous from public.esg_session_reports where session_id = p_session_id;
  if previous.body = body_text and previous.events = p_events then return previous; end if;
  if previous.revision is distinct from p_expected_revision then
    raise exception 'Le compte rendu a changé. Rechargez-le avant de le modifier.' using errcode = '40001';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_events) as e(
      id uuid, technique_id uuid, context text, outcome text, relative_grade text, attempts integer, successes integer
    )
    where e.id is null or e.context is null or e.context not in ('opposition','drill')
      or e.outcome is null or e.outcome not in ('success','failure','received')
      or e.relative_grade not in ('lower','equal','higher')
      or e.attempts < 1 or e.successes < 0 or e.successes > e.attempts
      or (e.outcome = 'received' and (e.attempts is not null or e.successes is not null))
      or (e.outcome = 'failure' and e.successes > 0) or (e.outcome = 'success' and e.successes = 0)
      or not exists (select 1 from public.esg_techniques t where t.id = e.technique_id
        and (t.owner_id in (select public.esg_linked_ids()) or public.esg_is_staff_owner(t.owner_id)))
  ) or (select count(distinct lower(value->>'id')) from jsonb_array_elements(p_events)) <> jsonb_array_length(p_events) then
    raise exception 'Vérifiez les techniques, les résultats et les compteurs.' using errcode = '22023';
  end if;

  insert into public.esg_session_reports(session_id, original_body, body, events)
    values (p_session_id, body_text, body_text, p_events)
    on conflict(session_id) do update set
      original_body = case when btrim(esg_session_reports.original_body) = '' then excluded.original_body else esg_session_reports.original_body end,
      body = excluded.body, events = excluded.events,
      revision = esg_session_reports.revision + 1, updated_at = now()
    returning * into saved;
  return saved;
end;
$$;
revoke all on function public.esg_save_session_report(uuid,text,jsonb,integer) from public, anon;
grant execute on function public.esg_save_session_report(uuid,text,jsonb,integer) to authenticated;
