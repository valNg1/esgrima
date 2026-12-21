import { youtubeChannelPath } from './channelLinks'
import { videoEmbed, youtubeId } from './resources'

export type InspirationPlatform = 'youtube' | 'facebook' | 'instagram'

export interface FighterLink { platform: InspirationPlatform; channel_path: string | null; profile_url: string | null }
export interface InspirationVideo { platform: InspirationPlatform; video_id: string; url: string | null }

const FACEBOOK_HOSTS = new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com'])
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com'])
const FACEBOOK_RESERVED = new Set(['watch', 'reel', 'reels', 'share', 'groups', 'videos', 'video', 'photo', 'photos', 'events', 'marketplace', 'gaming', 'stories', 'pages', 'login', 'help', 'policies', 'plugins', 'people', 'hashtag', 'profile.php', 'sharer', 'dialog'])
const INSTAGRAM_RESERVED = new Set(['p', 'reel', 'reels', 'tv', 'explore', 'stories', 'accounts', 'direct', 'about', 'developer'])

function httpsUrl(raw: string): URL | null {
  const s = raw.trim()
  const withScheme = /^(?:www\.|m\.|web\.)?(?:instagram|facebook)\.com\//i.test(s) ? `https://${s}` : s
  try {
    const u = new URL(withScheme)
    return u.protocol === 'https:' ? u : null
  } catch { return null }
}

export function parseFighterLink(raw: string): FighterLink | null {
  const youtube = youtubeChannelPath(raw)
  if (youtube) return { platform: 'youtube', channel_path: youtube, profile_url: null }
  const u = httpsUrl(raw)
  if (!u) return null
  const segments = u.pathname.split('/').filter(Boolean)
  if (INSTAGRAM_HOSTS.has(u.hostname)) {
    const [user, ...rest] = segments
    if (!user || rest.length || INSTAGRAM_RESERVED.has(user.toLowerCase()) || !/^[A-Za-z0-9._]{1,30}$/.test(user)) return null
    return { platform: 'instagram', channel_path: null, profile_url: `https://www.instagram.com/${user}/` }
  }
  if (FACEBOOK_HOSTS.has(u.hostname)) {
    if (segments.length === 1 && segments[0] === 'profile.php') {
      const id = u.searchParams.get('id')
      return id && /^\d{5,}$/.test(id) ? { platform: 'facebook', channel_path: null, profile_url: `https://www.facebook.com/profile.php?id=${id}` } : null
    }
    const [page, ...rest] = segments
    if (!page || rest.length || FACEBOOK_RESERVED.has(page.toLowerCase()) || !/^[A-Za-z0-9.-]{3,80}$/.test(page)) return null
    return { platform: 'facebook', channel_path: null, profile_url: `https://www.facebook.com/${page}` }
  }
  return null
}

export function parseInspirationVideo(raw: string): InspirationVideo | null {
  const yt = youtubeId(raw)
  if (yt && /^[A-Za-z0-9_-]{11}$/.test(yt)) return { platform: 'youtube', video_id: yt, url: null }
  const embed = videoEmbed(raw)
  if (!embed) return null
  if (embed.provider === 'instagram') {
    const m = embed.url.match(/^https:\/\/www\.instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)\/embed\/$/)
    return m ? { platform: 'instagram', video_id: `ig:${m[2]}`, url: `https://www.instagram.com/${m[1]}/${m[2]}/` } : null
  }
  if (embed.provider === 'facebook') {
    const href = new URL(embed.url).searchParams.get('href')
    if (!href) return null
    const h = new URL(href)
    const key = h.searchParams.get('v') ?? h.pathname.split('/').filter(Boolean).pop()
    return key && /^[A-Za-z0-9_-]{3,100}$/.test(key) ? { platform: 'facebook', video_id: `fb:${key}`, url: href } : null
  }
  return null
}

export function fighterLinkLabel(platform: InspirationPlatform): string {
  return platform === 'facebook' ? 'Ouvrir la page Facebook' : platform === 'instagram' ? 'Ouvrir le profil Instagram' : 'Ouvrir la chaîne YouTube'
}
