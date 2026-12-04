-- ESGRIMA — fiche technique complète (ESG-0002, règles DT bibliothèque initiale)
-- Rollback : alter table public.esg_techniques drop column code, drop column name_en, drop column name_pt,
--   drop column parent_id, drop column related_ids, drop column learned_on, drop column teacher,
--   drop column source_context, drop column variants, drop column opponent_reactions, drop column validation_status;
--   drop trigger esg_techniques_code on public.esg_techniques; drop function public.esg_assign_technique_code();
--   drop sequence public.esg_technique_code_seq;

create sequence if not exists public.esg_technique_code_seq;

alter table public.esg_techniques
  add column code text unique,
  add column name_en text,
  add column name_pt text,
  add column parent_id uuid references public.esg_techniques(id) on delete set null,
  add column related_ids uuid[] not null default '{}',
  add column learned_on date,
  add column teacher text,
  add column source_context text,
  add column variants text,
  add column opponent_reactions text,
  add column validation_status text not null default 'a_valider' check (validation_status in ('a_valider','valide'));

alter table public.esg_techniques alter column gi drop not null, alter column gi drop default;
alter table public.esg_techniques drop constraint if exists esg_techniques_mastery_check;
alter table public.esg_techniques alter column mastery drop not null, alter column mastery drop default;
update public.esg_techniques set mastery = null where mastery = 0;
alter table public.esg_techniques add constraint esg_techniques_mastery_check check (mastery is null or mastery between 1 and 5);
alter table public.esg_techniques add constraint esg_techniques_type_check
  check (technique_type is null or technique_type in ('technique','variante','drill','enchainement'));
create index on public.esg_techniques(parent_id);

create or replace function public.esg_assign_technique_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.code is null then
    new.code := 'ESG-T-' || lpad(nextval('public.esg_technique_code_seq')::text, 4, '0');
  end if;
  return new;
end $$;
revoke all on function public.esg_assign_technique_code() from public, anon, authenticated;

create trigger esg_techniques_code before insert on public.esg_techniques
  for each row execute function public.esg_assign_technique_code();

update public.esg_techniques set code = 'ESG-T-' || lpad(nextval('public.esg_technique_code_seq')::text, 4, '0') where code is null;
