// ESGRIMA — ARB-04 : fonction serveur YouTube (PRÉPARÉE, NON DÉPLOYÉE — en attente de validation DT et de la clé API).
// Secrets attendus (jamais dans Git ni dans le navigateur) : YOUTUBE_API_KEY, ESGRIMA_SYNC_SECRET ;
// SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis par la plateforme.
// Actions :
//   resolve { query }        (pratiquant connecté) → chaînes candidates à confirmer
//   follow  { channel_id }   (pratiquant connecté) → enregistre la chaîne et l'abonnement ; aucune nouveauté pour les anciennes vidéos
//   sync                     (tâche horaire, secret) → récupère les publications de chaque chaîne suivie une seule fois, crée les nouveautés
import { createClient } from 'npm:@supabase/supabase-js@2'
import { parseChannelInput, uploadsPlaylistId, isNewForFollower } from '../../../src/lib/youtube/channel.ts'

const API = 'https://www.googleapis.com/youtube/v3'
const KEY = Deno.env.get('YOUTUBE_API_KEY') ?? ''
const SYNC_SECRET = Deno.env.get('ESGRIMA_SYNC_SECRET') ?? ''
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const RETENTION_DAYS = 30

type Candidate = { channel_id: string; title: string; handle: string | null; thumbnail_url: string | null }

async function yt(path: string, params: Record<string, string>) {
  const url = new URL(`${API}/${path}`)
  for (const [k, v] of Object.entries({ ...params, key: KEY })) url.searchParams.set(k, v)
  const r = await fetch(url)
  if (!r.ok) throw new Error(`YouTube ${path} ${r.status}`)
  return await r.json()
}

const toCandidate = (it: { id: string; snippet: { title: string; customUrl?: string; thumbnails?: Record<string, { url: string }> } }): Candidate => ({
  channel_id: it.id, title: it.snippet.title, handle: it.snippet.customUrl ?? null,
  thumbnail_url: it.snippet.thumbnails?.medium?.url ?? it.snippet.thumbnails?.default?.url ?? null,
})

async function resolve(query: string): Promise<Candidate[]> {
  const q = parseChannelInput(query)
  if (!q) return []
  if (q.kind === 'search') {
    // search.list : quota dédié (100 recherches / jour) — 5 candidats au maximum.
    const s = await yt('search', { part: 'snippet', type: 'channel', q: q.value, maxResults: '5' })
    const ids = (s.items ?? []).map((i: { snippet: { channelId: string } }) => i.snippet.channelId).join(',')
    if (!ids) return []
    return ((await yt('channels', { part: 'snippet', id: ids })).items ?? []).map(toCandidate)
  }
  const param = q.kind === 'handle' ? { forHandle: q.value } : q.kind === 'id' ? { id: q.value } : { forUsername: q.value }
  return ((await yt('channels', { part: 'snippet', ...param })).items ?? []).map(toCandidate)
}

async function fetchUploads(channelId: string) {
  const playlist = uploadsPlaylistId(channelId)
  if (!playlist) return []
  const r = await yt('playlistItems', { part: 'snippet,contentDetails', playlistId: playlist, maxResults: '12' })
  return (r.items ?? []).map((i: { contentDetails: { videoId: string; videoPublishedAt?: string }; snippet: { title: string; publishedAt: string; thumbnails?: Record<string, { url: string }> } }) => ({
    video_id: i.contentDetails.videoId, channel_id: channelId, title: i.snippet.title,
    thumbnail_url: i.snippet.thumbnails?.medium?.url ?? i.snippet.thumbnails?.default?.url ?? null,
    published_at: i.contentDetails.videoPublishedAt ?? i.snippet.publishedAt, refreshed_at: new Date().toISOString(),
  }))
}

async function follow(userId: string, channelId: string) {
  const [c] = await resolve(channelId)
  if (!c) throw new Error('Chaîne introuvable')
  await admin.from('esg_yt_channels').upsert({ channel_id: c.channel_id, title: c.title, handle: c.handle, thumbnail_url: c.thumbnail_url, uploads_playlist_id: uploadsPlaylistId(c.channel_id), refreshed_at: new Date().toISOString() })
  await admin.from('esg_yt_follows').upsert({ user_id: userId, channel_id: c.channel_id }, { onConflict: 'user_id,channel_id', ignoreDuplicates: true })
  const videos = await fetchUploads(c.channel_id)
  if (videos.length) await admin.from('esg_yt_videos').upsert(videos)
  return c
}

async function sync() {
  const { data: follows } = await admin.from('esg_yt_follows').select('user_id, channel_id, followed_at')
  const byChannel = new Map<string, { user_id: string; followed_at: string }[]>()
  for (const f of follows ?? []) byChannel.set(f.channel_id, [...(byChannel.get(f.channel_id) ?? []), f])
  let created = 0
  for (const [channelId, followers] of byChannel) {
    try {
      const videos = await fetchUploads(channelId)
      if (!videos.length) continue
      await admin.from('esg_yt_videos').upsert(videos)
      const news = videos.flatMap((v) => followers.filter((f) => isNewForFollower(v.published_at, f.followed_at)).map((f) => ({ user_id: f.user_id, video_id: v.video_id })))
      if (news.length) {
        const { count } = await admin.from('esg_yt_news').upsert(news, { onConflict: 'user_id,video_id', ignoreDuplicates: true, count: 'exact' })
        created += count ?? 0
      }
      await admin.from('esg_yt_channels').update({ last_synced_at: new Date().toISOString() }).eq('channel_id', channelId)
    } catch (e) {
      console.error('sync', channelId, e instanceof Error ? e.message : e)
    }
  }
  // Conservation : métadonnées non rafraîchies depuis 30 jours supprimées (règles YouTube).
  await admin.from('esg_yt_videos').delete().lt('refreshed_at', new Date(Date.now() - RETENTION_DAYS * 864e5).toISOString())
  return { channels: byChannel.size, created }
}

Deno.serve(async (req) => {
  const cors = { 'Access-Control-Allow-Origin': 'https://esgrima.everboarding.fr', 'Access-Control-Allow-Headers': 'authorization, content-type, apikey', 'Content-Type': 'application/json' }
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (!KEY) return new Response(JSON.stringify({ error: 'Clé YouTube non configurée' }), { status: 503, headers: cors })
  try {
    const body = await req.json()
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    if (body.action === 'sync') {
      if (!SYNC_SECRET || token !== SYNC_SECRET) return new Response('{}', { status: 401, headers: cors })
      return new Response(JSON.stringify(await sync()), { headers: cors })
    }
    const { data: { user } } = await admin.auth.getUser(token)
    if (!user) return new Response('{}', { status: 401, headers: cors })
    const { data: member } = await admin.from('esg_members').select('user_id').eq('user_id', user.id).maybeSingle()
    if (!member) return new Response('{}', { status: 403, headers: cors })
    if (body.action === 'resolve') return new Response(JSON.stringify({ candidates: await resolve(String(body.query ?? '')) }), { headers: cors })
    if (body.action === 'follow') return new Response(JSON.stringify({ channel: await follow(user.id, String(body.channel_id ?? '')) }), { headers: cors })
    return new Response('{}', { status: 400, headers: cors })
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Erreur' }), { status: 500, headers: cors })
  }
})
