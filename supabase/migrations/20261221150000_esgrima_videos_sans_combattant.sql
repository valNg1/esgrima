-- ESG — Vidéos d'inspiration enregistrables sans combattant suivi. Migration additive : les lignes existantes gardent leur combattant.
-- Rollback (supprimer d'abord les vidéos libres : delete from public.esg_followed_videos where channel_id is null;) :
--   alter table public.esg_followed_videos alter column channel_id set not null;
alter table public.esg_followed_videos alter column channel_id drop not null;
