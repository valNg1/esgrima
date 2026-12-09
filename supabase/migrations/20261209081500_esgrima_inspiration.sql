-- Rollback after reverting the app: export subscriptions and videos before dropping either table.
create table public.esg_followed_channels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default public.esg_practitioner_key() references auth.users(id) on delete cascade,
  name text not null check(length(btrim(name)) between 1 and 120),
  channel_path text not null check(channel_path ~ '^/(@[a-zA-Z0-9._-]+|(channel|c|user)/[a-zA-Z0-9._-]+)$'),
  unique(owner_id, channel_path),
  unique(id, owner_id)
);
create table public.esg_followed_videos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default public.esg_practitioner_key() references auth.users(id) on delete cascade,
  channel_id uuid not null,
  video_id text not null check(video_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check(length(btrim(title)) between 1 and 180),
  created_at timestamptz not null default now(),
  unique(owner_id, video_id),
  foreign key(channel_id,owner_id) references public.esg_followed_channels(id,owner_id) on delete cascade
);
alter table public.esg_followed_channels enable row level security;
alter table public.esg_followed_videos enable row level security;
revoke all on public.esg_followed_channels,public.esg_followed_videos from public,anon,authenticated;
grant select,insert,delete on public.esg_followed_channels,public.esg_followed_videos to authenticated;
create policy esg_followed_channels_own on public.esg_followed_channels for all to authenticated
using ((select public.esg_is_member()) and owner_id=(select public.esg_practitioner_key()))
with check ((select public.esg_is_member()) and owner_id=(select public.esg_practitioner_key()));
create policy esg_followed_videos_own on public.esg_followed_videos for all to authenticated
using ((select public.esg_is_member()) and owner_id=(select public.esg_practitioner_key()))
with check ((select public.esg_is_member()) and owner_id=(select public.esg_practitioner_key()));
