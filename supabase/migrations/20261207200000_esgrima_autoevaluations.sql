-- ESGRIMA — P0 notation depuis le profil. Application autorisée par le PO le 07/12/2026 (urgence P0), schéma soumis au DT.
-- Autoévaluation d'une technique (efficacité, difficulté, préférence), distincte des expériences :
-- elle ne crée aucune expérience, n'attribue aucun point et n'entre pas dans le radar (Maîtrise).
-- Une ligne par pratiquant logique (comptes liés = une seule ligne) et par technique.
--
-- ROLLBACK :
--   drop function if exists public.esg_assess_technique(uuid, text, smallint);
--   drop table if exists public.esg_technique_assessments; drop function if exists public.esg_practitioner_key();

create or replace function public.esg_practitioner_key()
returns uuid language sql stable security definer set search_path = public as $$
  select coalesce((select practitioner_id from public.esg_practitioner_links where user_id = auth.uid()), auth.uid())
$$;
revoke all on function public.esg_practitioner_key() from public, anon;
grant execute on function public.esg_practitioner_key() to authenticated;

create table public.esg_technique_assessments (
  user_id uuid not null default public.esg_practitioner_key() references auth.users(id) on delete cascade,
  technique_id uuid not null references public.esg_techniques(id) on delete cascade,
  efficacy smallint check (efficacy between 1 and 5),
  difficulty smallint check (difficulty between 1 and 5),
  preference smallint check (preference between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, technique_id)
);
alter table public.esg_technique_assessments enable row level security;

revoke all on public.esg_technique_assessments from anon, authenticated;
grant select, delete on public.esg_technique_assessments to authenticated;
grant insert (technique_id, efficacy, difficulty, preference) on public.esg_technique_assessments to authenticated;
grant update (efficacy, difficulty, preference, updated_at) on public.esg_technique_assessments to authenticated;

create policy esg_assess_select on public.esg_technique_assessments for select to authenticated
  using ((select public.esg_is_member()) and user_id = (select public.esg_practitioner_key()));
create policy esg_assess_insert on public.esg_technique_assessments for insert to authenticated
  with check ((select public.esg_is_member()) and user_id = (select public.esg_practitioner_key())
    and exists (select 1 from public.esg_techniques t where t.id = technique_id and (t.owner_id = auth.uid() or public.esg_is_staff_owner(t.owner_id))));
create policy esg_assess_update on public.esg_technique_assessments for update to authenticated
  using ((select public.esg_is_member()) and user_id = (select public.esg_practitioner_key()))
  with check (user_id = (select public.esg_practitioner_key()));
create policy esg_assess_delete on public.esg_technique_assessments for delete to authenticated
  using ((select public.esg_is_member()) and user_id = (select public.esg_practitioner_key()));

-- Une note = un champ, écrit atomiquement (les deux autres notes ne sont jamais écrasées). SECURITY INVOKER : la RLS s'applique.
create or replace function public.esg_assess_technique(p_technique uuid, p_field text, p_value smallint)
returns public.esg_technique_assessments language plpgsql security invoker set search_path = public as $$
declare r public.esg_technique_assessments;
begin
  if p_value is not null and (p_value < 1 or p_value > 5) then raise exception 'Note hors bornes'; end if;
  if p_field = 'efficacy' then
    insert into public.esg_technique_assessments (technique_id, efficacy) values (p_technique, p_value)
    on conflict (user_id, technique_id) do update set efficacy = excluded.efficacy, updated_at = now() returning * into r;
  elsif p_field = 'difficulty' then
    insert into public.esg_technique_assessments (technique_id, difficulty) values (p_technique, p_value)
    on conflict (user_id, technique_id) do update set difficulty = excluded.difficulty, updated_at = now() returning * into r;
  elsif p_field = 'preference' then
    insert into public.esg_technique_assessments (technique_id, preference) values (p_technique, p_value)
    on conflict (user_id, technique_id) do update set preference = excluded.preference, updated_at = now() returning * into r;
  else
    raise exception 'Champ inconnu';
  end if;
  if r.technique_id is null then raise exception 'Note non enregistrée'; end if;
  return r;
end $$;
revoke all on function public.esg_assess_technique(uuid, text, smallint) from public, anon;
grant execute on function public.esg_assess_technique(uuid, text, smallint) to authenticated;
