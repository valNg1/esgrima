-- ESGRIMA — ARB-04 : PROPOSITION SOUMISE AU DT, NON APPLIQUÉE.
-- À déplacer dans supabase/migrations/ uniquement après validation DT (schéma, RLS, synchronisation).
--
-- ROLLBACK :
--   drop table if exists public.esg_yt_news; drop table if exists public.esg_yt_follows;
--   drop table if exists public.esg_yt_videos; drop table if exists public.esg_yt_channels;

-- 1. Chaînes (mutualisées entre pratiquants) : écriture réservée à la fonction serveur (service role).
create table public.esg_yt_channels (
  channel_id text primary key check (channel_id ~ '^UC[A-Za-z0-9_-]{22}$'),
  title text not null,
  handle text,
  thumbnail_url text,
  uploads_playlist_id text not null,
  last_synced_at timestamptz,
  refreshed_at timestamptz not null default now()
);

-- 2. Vidéos (dédupliquées par identifiant YouTube).
create table public.esg_yt_videos (
  video_id text primary key,
  channel_id text not null references public.esg_yt_channels(channel_id) on delete cascade,
  title text not null,
  thumbnail_url text,
  published_at timestamptz not null,
  refreshed_at timestamptz not null default now()
);
create index esg_yt_videos_channel_published on public.esg_yt_videos (channel_id, published_at desc);

-- 3. Abonnements personnels (indépendants du compte YouTube).
create table public.esg_yt_follows (
  user_id uuid not null references auth.users(id) on delete cascade,
  channel_id text not null references public.esg_yt_channels(channel_id) on delete cascade,
  followed_at timestamptz not null default now(),
  primary key (user_id, channel_id)
);

-- 4. Nouveautés (une par pratiquant et par vidéo, état consulté).
create table public.esg_yt_news (
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null references public.esg_yt_videos(video_id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  primary key (user_id, video_id)
);

alter table public.esg_yt_channels enable row level security;
alter table public.esg_yt_videos enable row level security;
alter table public.esg_yt_follows enable row level security;
alter table public.esg_yt_news enable row level security;

-- Lecture des chaînes et vidéos : seulement celles que le pratiquant (ou un compte lié) suit.
create policy esg_yt_channels_select on public.esg_yt_channels for select to authenticated
  using ((select public.esg_is_member()) and exists (select 1 from public.esg_yt_follows f where f.channel_id = esg_yt_channels.channel_id and f.user_id in (select public.esg_linked_ids())));
create policy esg_yt_videos_select on public.esg_yt_videos for select to authenticated
  using ((select public.esg_is_member()) and exists (select 1 from public.esg_yt_follows f where f.channel_id = esg_yt_videos.channel_id and f.user_id in (select public.esg_linked_ids())));

-- Abonnements : lecture et désabonnement par le pratiquant (comptes liés) ; création par la fonction serveur après confirmation.
create policy esg_yt_follows_select on public.esg_yt_follows for select to authenticated using (user_id in (select public.esg_linked_ids()));
create policy esg_yt_follows_delete on public.esg_yt_follows for delete to authenticated using (user_id in (select public.esg_linked_ids()));

-- Nouveautés : lecture et marquage « consulté » par le pratiquant ; création par la fonction serveur uniquement.
create policy esg_yt_news_select on public.esg_yt_news for select to authenticated using (user_id in (select public.esg_linked_ids()));
create policy esg_yt_news_update on public.esg_yt_news for update to authenticated using (user_id in (select public.esg_linked_ids())) with check (user_id in (select public.esg_linked_ids()));

-- Tâche horaire (après déploiement de la fonction ; URL et clé de service dans Vault, jamais en clair) :
-- select cron.schedule('esgrima-youtube-sync', '7 * * * *', $$ select net.http_post(
--   url := (select decrypted_secret from vault.decrypted_secrets where name = 'esgrima_project_url') || '/functions/v1/youtube-sync',
--   headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'esgrima_sync_secret')),
--   body := '{"action":"sync"}'::jsonb) $$);
