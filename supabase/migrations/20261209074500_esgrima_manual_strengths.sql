-- Rollback after reverting the app: export strengths before removing this column.
alter table public.esg_practitioner_profiles add column strengths text[] not null default '{}'
  check (cardinality(strengths) <= 3 and array_position(strengths, null) is null
    and length(array_to_string(strengths, '')) <= 240);
