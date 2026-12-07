// ARB-04 — logique pure partagée (navigateur et fonction serveur) : aucune clé, aucun appel réseau.
export type ChannelQuery = { kind: 'handle' | 'id' | 'username' | 'search'; value: string }

const HOSTS = /^(?:www\.|m\.)?youtube\.com$/i
const CHANNEL_ID = /^UC[\w-]{22}$/
const HANDLE = /^@[\w.-]{3,100}$/

export function parseChannelInput(raw: string): ChannelQuery | null {
  const s = raw.trim()
  if (!s || s.length > 200) return null
  if (HANDLE.test(s)) return { kind: 'handle', value: s }
  if (CHANNEL_ID.test(s)) return { kind: 'id', value: s }
  const looksLikeUrl = /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}\//i.test(s) || /^https?:\/\//i.test(s)
  if (!looksLikeUrl) return { kind: 'search', value: s }
  let url: URL
  try { url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`) } catch { return null }
  if (!HOSTS.test(url.hostname)) return null
  const [first, second] = url.pathname.split('/').filter(Boolean)
  if (first && HANDLE.test(decodeURIComponent(first))) return { kind: 'handle', value: decodeURIComponent(first) }
  if (first === 'channel' && second && CHANNEL_ID.test(second)) return { kind: 'id', value: second }
  if (first === 'user' && second) return { kind: 'username', value: second }
  if (first === 'c' && second) return { kind: 'search', value: decodeURIComponent(second) }
  return null
}

/** La playlist « uploads » d'une chaîne a le même suffixe que son identifiant (UC… → UU…). */
export function uploadsPlaylistId(channelId: string): string | null {
  return CHANNEL_ID.test(channelId) ? `UU${channelId.slice(2)}` : null
}

/** Une vidéo n'est une nouveauté que si elle a été publiée après l'abonnement du pratiquant. */
export function isNewForFollower(publishedAt: string, followedAt: string): boolean {
  return Date.parse(publishedAt) > Date.parse(followedAt)
}

export function dedupeVideos<T extends { video_id: string; fetched_at: string }>(rows: T[]): T[] {
  const best = new Map<string, T>()
  for (const r of rows) {
    const cur = best.get(r.video_id)
    if (!cur || r.fetched_at > cur.fetched_at) best.set(r.video_id, r)
  }
  return [...best.values()].sort((a, b) => a.video_id.localeCompare(b.video_id))
}
