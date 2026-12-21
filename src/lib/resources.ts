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

export type VideoProvider = 'youtube' | 'facebook' | 'instagram'
export interface VideoEmbed { provider: VideoProvider; url: string; portrait: boolean }

const FACEBOOK_HOSTS = new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com', 'mbasic.facebook.com'])
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com'])

function facebookHref(u: URL): string | null {
  const path = u.pathname
  let m: RegExpMatchArray | null
  if (/^\/watch\/?$/.test(path)) {
    const id = u.searchParams.get('v')
    return id && /^\d{5,}$/.test(id) ? `https://www.facebook.com/watch/?v=${id}` : null
  }
  if ((m = path.match(/^\/reel\/(\d{5,})\/?$/))) return `https://www.facebook.com/reel/${m[1]}`
  if ((m = path.match(/^\/share\/([vr])\/([A-Za-z0-9_-]+)\/?$/))) return `https://www.facebook.com/share/${m[1]}/${m[2]}/`
  if ((m = path.match(/^\/(?:([A-Za-z0-9._-]+)\/)?videos\/(?:[^/]+\/)?(\d{5,})\/?$/))) {
    return `https://www.facebook.com/${m[1] ? `${m[1]}/` : ''}videos/${m[2]}/`
  }
  return null
}

export function videoEmbed(raw: string): VideoEmbed | null {
  const youtube = youtubeEmbedUrl(raw)
  if (youtube) return { provider: 'youtube', url: youtube, portrait: false }
  if (!isHttpUrl(raw)) return null
  const u = new URL(raw)
  if (u.protocol !== 'https:') return null
  if (FACEBOOK_HOSTS.has(u.hostname)) {
    const href = facebookHref(u)
    return href ? { provider: 'facebook', url: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&show_text=false`, portrait: false } : null
  }
  if (INSTAGRAM_HOSTS.has(u.hostname)) {
    const m = u.pathname.match(/^\/(?:[A-Za-z0-9._]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)\/?$/)
    return m ? { provider: 'instagram', url: `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed/`, portrait: true } : null
  }
  return null
}

export function videoEmbedUrl(raw: string): string | null {
  return videoEmbed(raw)?.url ?? null
}

export function techniqueResources(t: Technique): ResolvedResource[] {
  const raw = [...(t.video_url ? [{ title: 'Vidéo', url: t.video_url }] : []), ...(Array.isArray(t.resources) ? t.resources : [])]
  const seen = new Set<string>()
  const out: ResolvedResource[] = []
  for (const r of raw) {
    if (!r || typeof r.url !== 'string' || !isHttpUrl(r.url) || seen.has(r.url)) continue
    seen.add(r.url)
    const title = typeof r.title === 'string' && r.title.trim() ? r.title.trim() : new URL(r.url).hostname.replace(/^www\./, '')
    out.push({ title, url: r.url, embedUrl: videoEmbedUrl(r.url) })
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
