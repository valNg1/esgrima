import { describe, it, expect } from 'vitest'
import { youtubeEmbedUrl, techniqueResources, youtubeSearchUrl, isHttpUrl } from '../resources'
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
