-- Rollback after reverting the app: export declared grades before removing this table.
create table public.esg_practitioner_profiles (
  practitioner_id uuid primary key default public.esg_practitioner_key() references auth.users(id) on delete cascade,
  belt text check (belt in ('white','blue','purple','brown','black'))
);
alter table public.esg_practitioner_profiles enable row level security;
revoke all on public.esg_practitioner_profiles from anon, authenticated;
grant select,insert,update on public.esg_practitioner_profiles to authenticated;
create policy esg_practitioner_profiles_own on public.esg_practitioner_profiles for all to authenticated
using ((select public.esg_is_member()) and practitioner_id=(select public.esg_practitioner_key()))
with check ((select public.esg_is_member()) and practitioner_id=(select public.esg_practitioner_key()));
