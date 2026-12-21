-- ESG — Inspirations Facebook / Instagram en plus de YouTube. Migration additive : les lignes existantes (YouTube) restent valides.
-- Rollback (supprimer d'abord les lignes non YouTube : delete from public.esg_followed_videos where platform<>'youtube'; delete from public.esg_followed_channels where platform<>'youtube';) :
--   alter table public.esg_followed_videos drop constraint esg_followed_videos_platform_ck, drop constraint esg_followed_videos_video_id_check, drop column platform, drop column url;
--   alter table public.esg_followed_videos add constraint esg_followed_videos_video_id_check check(video_id ~ '^[A-Za-z0-9_-]{11}$');
--   alter table public.esg_followed_channels drop constraint esg_followed_channels_platform_ck, drop constraint esg_followed_channels_profile_url_key, drop column platform, drop column profile_url;
--   alter table public.esg_followed_channels alter column channel_path set not null;
--   alter table public.esg_followed_channels add constraint esg_followed_channels_channel_path_check check(channel_path ~ '^/(@[a-zA-Z0-9._-]+|(channel|c|user)/[a-zA-Z0-9._-]+)$');
alter table public.esg_followed_channels
  add column platform text not null default 'youtube',
  add column profile_url text;
alter table public.esg_followed_channels alter column channel_path drop not null;
alter table public.esg_followed_channels drop constraint esg_followed_channels_channel_path_check;
alter table public.esg_followed_channels
  add constraint esg_followed_channels_platform_ck check (
    (platform = 'youtube' and profile_url is null and channel_path ~ '^/(@[a-zA-Z0-9._-]+|(channel|c|user)/[a-zA-Z0-9._-]+)$')
    or (platform = 'instagram' and channel_path is null and profile_url ~ '^https://www\.instagram\.com/[A-Za-z0-9._]{1,30}/$')
    or (platform = 'facebook' and channel_path is null and length(profile_url) <= 200 and profile_url ~ '^https://www\.facebook\.com/(profile\.php\?id=[0-9]{5,}|[A-Za-z0-9.-]{3,80})$')
  ),
  add constraint esg_followed_channels_profile_url_key unique (owner_id, profile_url);

alter table public.esg_followed_videos
  add column platform text not null default 'youtube',
  add column url text;
alter table public.esg_followed_videos drop constraint esg_followed_videos_video_id_check;
alter table public.esg_followed_videos
  add constraint esg_followed_videos_platform_ck check (
    (platform = 'youtube' and url is null and video_id ~ '^[A-Za-z0-9_-]{11}$')
    or (platform = 'instagram' and video_id ~ '^ig:[A-Za-z0-9_-]{3,100}$' and url ~ '^https://www\.instagram\.com/(p|reel|tv)/[A-Za-z0-9_-]+/$')
    or (platform = 'facebook' and video_id ~ '^fb:[A-Za-z0-9_-]{3,100}$' and length(url) <= 300 and url ~ '^https://www\.facebook\.com/')
  );
