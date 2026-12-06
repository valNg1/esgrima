import type { Technique } from '../types'

export interface ResolvedResource {
  title: string
  url: string
  embedUrl: string | null
}

export function isHttpUrl(v: string): boolean {
  try {
    const u = new URL(v)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

function seconds(t: string | null): number | null {
  if (!t) return null
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/)
  if (!m) return null
  const n = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)
  return n > 0 ? n : null
}

export function youtubeEmbedUrl(raw: string): string | null {
  if (!isHttpUrl(raw)) return null
  const u = new URL(raw)
  const host = u.hostname.replace(/^www\.|^m\./, '')
  let id: string | null = null
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') id = u.searchParams.get('v')
    else {
      const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)
      id = m?.[1] ?? null
    }
  }
  if (!id || !/^[A-Za-z0-9_-]{6,}$/.test(id)) return null
  const start = seconds(u.searchParams.get('t') ?? u.searchParams.get('start'))
  return `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ''}`
}

export function techniqueResources(t: Technique): ResolvedResource[] {
  const raw = [...(t.video_url ? [{ title: 'Vidéo', url: t.video_url }] : []), ...(Array.isArray(t.resources) ? t.resources : [])]
  const seen = new Set<string>()
  const out: ResolvedResource[] = []
  for (const r of raw) {
    if (!r || typeof r.url !== 'string' || !isHttpUrl(r.url) || seen.has(r.url)) continue
    seen.add(r.url)
    const title = typeof r.title === 'string' && r.title.trim() ? r.title.trim() : new URL(r.url).hostname.replace(/^www\./, '')
    out.push({ title, url: r.url, embedUrl: youtubeEmbedUrl(r.url) })
  }
  return out
}

export function youtubeSearchUrl(t: Technique): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${t.name_en || t.name} BJJ`)}`
}

export function youtubeId(raw: string): string | null {
  const e = youtubeEmbedUrl(raw)
  return e ? e.split('/embed/')[1]?.split('?')[0] ?? null : null
}

export function youtubeThumbnail(raw: string | null | undefined): string | null {
  const embed = raw ? youtubeEmbedUrl(raw) : null
  const id = embed?.match(/\/embed\/([A-Za-z0-9_-]+)/)?.[1]
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null
}
