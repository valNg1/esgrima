-- ESGRIMA — Arbitrage DT/PO du 09/12/2026 (reworks RW-0001 FCT-01 / RW-0002 FCT-06) : l'Arsenal est la source unique
-- des évaluations ; trois axes notés de 1 à 5 : Facilité (ease), Efficacité (efficacy), Expérience (experience).
-- Additive : efficacy est conservée telle quelle ; difficulty et preference (notes originales du PO) sont conservées
-- et ne sont ni converties ni réinterprétées.
--
-- ROLLBACK :
--   restaurer la fonction esg_assess_technique de 20261207200000_esgrima_autoevaluations.sql ;
--   revoke insert (ease, experience), update (ease, experience) on public.esg_technique_assessments from authenticated;
--   alter table public.esg_technique_assessments drop column if exists ease, drop column if exists experience;

alter table public.esg_technique_assessments
  add column if not exists ease smallint check (ease between 1 and 5),
  add column if not exists experience smallint check (experience between 1 and 5);

grant insert (ease, experience) on public.esg_technique_assessments to authenticated;
grant update (ease, experience) on public.esg_technique_assessments to authenticated;

create or replace function public.esg_assess_technique(p_technique uuid, p_field text, p_value smallint)
returns public.esg_technique_assessments language plpgsql security invoker set search_path = public as $$
declare r public.esg_technique_assessments;
begin
  if p_value is not null and (p_value < 1 or p_value > 5) then raise exception 'Note hors bornes'; end if;
  if p_field = 'efficacy' then
    insert into public.esg_technique_assessments (technique_id, efficacy) values (p_technique, p_value)
    on conflict (user_id, technique_id) do update set efficacy = excluded.efficacy, updated_at = now() returning * into r;
  elsif p_field = 'ease' then
    insert into public.esg_technique_assessments (technique_id, ease) values (p_technique, p_value)
    on conflict (user_id, technique_id) do update set ease = excluded.ease, updated_at = now() returning * into r;
  elsif p_field = 'experience' then
    insert into public.esg_technique_assessments (technique_id, experience) values (p_technique, p_value)
    on conflict (user_id, technique_id) do update set experience = excluded.experience, updated_at = now() returning * into r;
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
