import { describe, it, expect } from 'vitest'
import { videoEmbed, videoEmbedUrl, youtubeEmbedUrl, techniqueResources, youtubeSearchUrl, isHttpUrl } from '../resources'
import { tech } from '../../test/fixtures'

describe('youtubeEmbedUrl', () => {
  it.each([
    ['https://www.youtube.com/watch?v=abcdEFGH123', 'https://www.youtube-nocookie.com/embed/abcdEFGH123'],
    ['https://youtu.be/abcdEFGH123', 'https://www.youtube-nocookie.com/embed/abcdEFGH123'],
    ['https://youtube.com/shorts/abcdEFGH123', 'https://www.youtube-nocookie.com/embed/abcdEFGH123'],
    ['https://www.youtube.com/watch?v=abcdEFGH123&t=95s', 'https://www.youtube-nocookie.com/embed/abcdEFGH123?start=95'],
    ['https://youtu.be/abcdEFGH123?t=42', 'https://www.youtube-nocookie.com/embed/abcdEFGH123?start=42'],
  ])('%s', (input, expected) => {
    expect(youtubeEmbedUrl(input)).toBe(expected)
  })
  it('renvoie null hors YouTube ou URL invalide', () => {
    expect(youtubeEmbedUrl('https://vimeo.com/1')).toBeNull()
    expect(youtubeEmbedUrl('pas une url')).toBeNull()
  })
})

describe('techniqueResources', () => {
  it('fusionne video_url et ressources, sans doublon', () => {
    const t = tech({ id: 't', name: 'T', video_url: 'https://youtu.be/abcdEFGH123', resources: [
      { title: 'Démo', url: 'https://youtu.be/abcdEFGH123' },
      { title: 'Article', url: 'https://example.org/a' },
    ] })
    const r = techniqueResources(t)
    expect(r.map((x) => x.url)).toEqual(['https://youtu.be/abcdEFGH123', 'https://example.org/a'])
    expect(r[0].embedUrl).toContain('youtube-nocookie')
    expect(r[1].embedUrl).toBeNull()
  })
  it('ignore les ressources mal formées', () => {
    const t = tech({ id: 't', name: 'T', resources: [{ title: 'x', url: 'javascript:alert(1)' }, { title: '', url: 'https://ok.org' }] as never })
    expect(techniqueResources(t).map((x) => x.url)).toEqual(['https://ok.org'])
    expect(techniqueResources(t)[0].title).toBe('ok.org')
  })
})

describe('youtubeSearchUrl / isHttpUrl', () => {
  it('construit une recherche à partir du nom anglais en priorité', () => {
    expect(youtubeSearchUrl(tech({ id: 't', name: 'Clé de bras', name_en: 'Armbar' }))).toBe('https://www.youtube.com/results?search_query=Armbar%20BJJ')
    expect(youtubeSearchUrl(tech({ id: 't', name: 'Clé de bras' }))).toBe('https://www.youtube.com/results?search_query=Cl%C3%A9%20de%20bras%20BJJ')
  })
  it('valide http(s) uniquement', () => {
    expect(isHttpUrl('https://a.b')).toBe(true)
    expect(isHttpUrl('ftp://a.b')).toBe(false)
    expect(isHttpUrl('nope')).toBe(false)
  })
})

import { youtubeThumbnail } from '../resources'
describe('youtubeThumbnail', () => {
  it('vignette officielle YouTube depuis une URL vidéo', () => {
    expect(youtubeThumbnail('https://youtu.be/abcdefghijk')).toBe('https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg')
    expect(youtubeThumbnail('https://www.youtube.com/watch?v=abcdefghijk&t=30')).toBe('https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg')
  })
  it('null hors YouTube', () => {
    expect(youtubeThumbnail('https://example.org/x.mp4')).toBeNull()
    expect(youtubeThumbnail(null)).toBeNull()
  })
})

describe('videoEmbed — YouTube, Facebook, Instagram', () => {
  const fb = (href: string) => `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&show_text=false`
  it.each([
    ['https://www.facebook.com/watch/?v=123456789012345', fb('https://www.facebook.com/watch/?v=123456789012345')],
    ['https://m.facebook.com/watch/?v=123456789012345&ref=sharing', fb('https://www.facebook.com/watch/?v=123456789012345')],
    ['https://www.facebook.com/infinitycombat/videos/987654321/', fb('https://www.facebook.com/infinitycombat/videos/987654321/')],
    ['https://www.facebook.com/reel/555666777?mibextid=abc', fb('https://www.facebook.com/reel/555666777')],
    ['https://www.facebook.com/share/v/1AbCdEf/', fb('https://www.facebook.com/share/v/1AbCdEf/')],
    ['https://www.facebook.com/share/r/1AbCdEf/', fb('https://www.facebook.com/share/r/1AbCdEf/')],
  ])('Facebook %s', (input, url) => {
    expect(videoEmbed(input)).toEqual({ provider: 'facebook', url, portrait: false })
  })
  it.each([
    ['https://www.instagram.com/p/CxYz_123-Ab/', 'https://www.instagram.com/p/CxYz_123-Ab/embed/'],
    ['https://www.instagram.com/reel/CxYz123/?igsh=abc', 'https://www.instagram.com/reel/CxYz123/embed/'],
    ['https://instagram.com/reels/CxYz123/', 'https://www.instagram.com/reel/CxYz123/embed/'],
    ['https://www.instagram.com/tv/CxYz123', 'https://www.instagram.com/tv/CxYz123/embed/'],
    ['https://www.instagram.com/judoka.fr/reel/CxYz123/', 'https://www.instagram.com/reel/CxYz123/embed/'],
  ])('Instagram %s', (input, url) => {
    expect(videoEmbed(input)).toEqual({ provider: 'instagram', url, portrait: true })
  })
  it('YouTube inchangé', () => {
    expect(videoEmbed('https://youtu.be/dQw4w9WgXcQ?t=42')).toEqual({ provider: 'youtube', url: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=42', portrait: false })
  })
  it.each([
    'https://www.facebook.com/', 'https://www.facebook.com/infinitycombat', 'https://www.facebook.com/photo/?fbid=1',
    'https://fb.watch/abc123/', 'https://www.instagram.com/', 'https://www.instagram.com/judoka.fr/', 'https://www.instagram.com/p/',
    'https://www.instagram.com/p/a b/', 'https://evil.com/?u=https://www.instagram.com/p/AAA/', 'https://www.facebook.com.evil.com/watch/?v=1',
    'https://notinstagram.com/p/AAA/', 'javascript:alert(1)', 'ftp://www.facebook.com/watch/?v=1', 'pas une url', '',
  ])('refuse ou ignore %s', (input) => {
    expect(videoEmbedUrl(input)).toBeNull()
  })
  it('Facebook : l’identifiant vidéo est obligatoire', () => {
    expect(videoEmbedUrl('https://www.facebook.com/watch/?v=')).toBeNull()
    expect(videoEmbedUrl('https://www.facebook.com/watch/?v=abc')).toBeNull()
  })
  it('techniqueResources active l’intégration pour Facebook et Instagram', () => {
    const res = techniqueResources({ video_url: null, resources: [{ title: 'Reel', url: 'https://www.instagram.com/reel/AbC123/' }, { title: 'FB', url: 'https://www.facebook.com/watch/?v=42424242' }] } as never)
    expect(res.map((r) => r.embedUrl && new URL(r.embedUrl).hostname)).toEqual(['www.instagram.com', 'www.facebook.com'])
  })
})
