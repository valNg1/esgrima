export function youtubeChannelPath(value: string) {
  const cleaned = value.trim()
  if (/^@[a-zA-Z0-9._-]+$/.test(cleaned)) return '/' + cleaned.toLowerCase()
  try {
    const url = new URL(cleaned)
    if (url.protocol !== 'https:' || !['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) return null
    const path = url.pathname.match(/^\/(?:@[a-zA-Z0-9._-]+|(?:channel|c|user)\/[a-zA-Z0-9._-]+)(?=\/|$)/)?.[0]
    return path?.startsWith('/@') ? path.toLowerCase() : path ?? null
  } catch { return null }
}
